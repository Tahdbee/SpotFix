import { NextRequest, NextResponse } from "next/server";
import type { PoolClient, QueryResultRow } from "pg";
import { authorizeApiRequest, getDatabasePool } from "@/lib/auth";
import {
  complaintStatusLabels,
  type ComplaintStatusCode,
} from "@/lib/complaint-status";
import {
  ComplaintStatusConflictError,
  InvalidComplaintStatusTransitionError,
  transitionComplaintStatus,
} from "@/lib/complaint-status-transitions";
import { getTechnicianStatusUpdateError } from "@/lib/technician-status-validation";

type ComplaintStatusRouteContext = {
  params: Promise<{ id: string }>;
};

type ComplaintStatusBody = {
  status: ComplaintStatusCode;
  notes?: string;
};

type ComplaintStatusRow = QueryResultRow & {
  status: ComplaintStatusCode;
  assignedTo: string | null;
};

const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const requestedStatuses: readonly ComplaintStatusCode[] = [
  "in_progress",
  "resolved",
  "closed",
];

function isComplaintStatusBody(value: unknown): value is ComplaintStatusBody {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  const body = value as Record<string, unknown>;
  return (
    typeof body.status === "string" &&
    requestedStatuses.some((status) => status === body.status) &&
    (body.notes === undefined || typeof body.notes === "string")
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: ComplaintStatusRouteContext,
) {
  const authorization = await authorizeApiRequest(request, [
    "technician",
    "unit_head",
  ]);
  if (authorization.response) {
    return authorization.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Choose the next valid complaint status." },
      { status: 400 },
    );
  }
  if (!isComplaintStatusBody(body)) {
    return NextResponse.json(
      { error: "Choose the next valid complaint status." },
      { status: 400 },
    );
  }

  const technicianUpdateError =
    authorization.session.role === "technician"
      ? getTechnicianStatusUpdateError(body.status, body.notes)
      : null;
  if (technicianUpdateError) {
    return NextResponse.json(
      { error: technicianUpdateError },
      { status: 400 },
    );
  }

  if (
    (authorization.session.role === "technician" &&
      body.status !== "in_progress" &&
      body.status !== "resolved") ||
    (authorization.session.role === "unit_head" && body.status !== "closed")
  ) {
    return NextResponse.json(
      { error: "You do not have permission to make that status update." },
      { status: 403 },
    );
  }

  const { id } = await params;
  if (!uuidPattern.test(id)) {
    return NextResponse.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  let client: PoolClient | undefined;
  let transactionStarted = false;
  try {
    client = await getDatabasePool().connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const complaintResult = await client.query<ComplaintStatusRow>(
      `SELECT status, assigned_to AS "assignedTo"
       FROM complaints
       WHERE id = $1
       FOR UPDATE`,
      [id],
    );
    const complaint = complaintResult.rows[0];
    if (!complaint) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { error: "Complaint not found." },
        { status: 404 },
      );
    }

    if (
      authorization.session.role === "technician" &&
      complaint.assignedTo !== authorization.session.userId
    ) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { error: "You can only update complaints assigned to you." },
        { status: 403 },
      );
    }

    const progressNotes = body.notes?.trim() ?? "";
    const historyNote =
      progressNotes ||
      (body.status === "closed"
        ? "Complaint closed by Unit Head."
        : `Status changed to ${complaintStatusLabels[body.status]} by assigned technician.`);
    const historyEvent = await transitionComplaintStatus(client, {
      complaintId: id,
      from: complaint.status,
      to: body.status,
      actorId: authorization.session.userId,
      notes: historyNote,
    });

    if (
      authorization.session.role === "technician" &&
      body.status === "resolved"
    ) {
      await client.query(
        `UPDATE complaints
         SET resolution_note = $2
         WHERE id = $1`,
        [id, progressNotes],
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;
    return NextResponse.json(
      {
        complaint: {
          id,
          status: body.status,
          resolutionNote:
            body.status === "resolved" ? progressNotes : undefined,
        },
        historyEvent: {
          eventType: body.status === "closed" ? "closed" : "status_changed",
          toStatus: body.status,
          createdAt: historyEvent?.createdAt,
          note: historyNote,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error(
          "Could not roll back complaint status update.",
          rollbackError,
        );
      }
    }
    if (error instanceof InvalidComplaintStatusTransitionError) {
      return NextResponse.json(
        {
          error: error.message,
          nextAllowedStatus: error.expectedStatus,
        },
        { status: 409 },
      );
    }
    if (error instanceof ComplaintStatusConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("Could not update complaint status.", error);
    return NextResponse.json(
      { error: "Unable to update complaint status right now. Please try again." },
      { status: 500 },
    );
  } finally {
    client?.release();
  }
}
