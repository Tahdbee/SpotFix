import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient, QueryResultRow } from "pg";
import { authorizeApiRequest, getDatabasePool } from "@/lib/auth";
import {
  isComplaintAssignmentLocked,
  type ComplaintStatusCode,
} from "@/lib/complaint-status";
import { transitionComplaintStatus } from "@/lib/complaint-status-transitions";
import {
  getUnitHeadComplaint,
  listUnitHeadComplaintAttachments,
  listUnitHeadComplaintEvents,
  type ComplaintPriorityCode,
} from "@/lib/unit-head-complaints";

type ComplaintRouteContext = {
  params: Promise<{ id: string }>;
};

const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const priorityOptions: readonly ComplaintPriorityCode[] = [
  "low",
  "medium",
  "high",
  "urgent",
];

type ComplaintAssignmentBody = {
  priority: ComplaintPriorityCode;
  assignedTo: string;
};

type ExistingComplaintRow = QueryResultRow & {
  status: ComplaintStatusCode;
  priority: ComplaintPriorityCode | null;
  assignedTo: string | null;
};

function isComplaintAssignmentBody(
  value: unknown,
): value is ComplaintAssignmentBody {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const body = value as Record<string, unknown>;
  return (
    typeof body.priority === "string" &&
    priorityOptions.some((priority) => priority === body.priority) &&
    typeof body.assignedTo === "string" &&
    uuidPattern.test(body.assignedTo)
  );
}

export async function GET(
  request: NextRequest,
  { params }: ComplaintRouteContext,
) {
  const authorization = await authorizeApiRequest(request, ["unit_head"]);
  if (authorization.response) {
    return authorization.response;
  }

  const { id } = await params;
  if (!uuidPattern.test(id)) {
    return NextResponse.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  try {
    const complaint = await getUnitHeadComplaint(id);
    if (!complaint) {
      return NextResponse.json(
        { error: "Complaint not found." },
        { status: 404 },
      );
    }

    const [history, attachments] = await Promise.all([
      listUnitHeadComplaintEvents(complaint.id),
      listUnitHeadComplaintAttachments(complaint.id),
    ]);
    return NextResponse.json(
      { complaint, history, attachments },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not load complaint details for unit head.", error);
    return NextResponse.json(
      { error: "Unable to load complaint details right now. Please try again." },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: ComplaintRouteContext,
) {
  const authorization = await authorizeApiRequest(request, ["unit_head"]);
  if (authorization.response) {
    return authorization.response;
  }

  const { id } = await params;
  if (!uuidPattern.test(id)) {
    return NextResponse.json(
      { error: "Complaint not found." },
      { status: 404 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Choose a priority and an active technician." },
      { status: 400 },
    );
  }
  if (!isComplaintAssignmentBody(body)) {
    return NextResponse.json(
      { error: "Choose a priority and an active technician." },
      { status: 400 },
    );
  }

  let client: PoolClient | undefined;
  let transactionStarted = false;
  try {
    client = await getDatabasePool().connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const complaintResult = await client.query<ExistingComplaintRow>(
      `SELECT
         status,
         priority,
         assigned_to AS "assignedTo"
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

    if (isComplaintAssignmentLocked(complaint.status)) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { error: "Assignments cannot be changed after work has started." },
        { status: 409 },
      );
    }

    const technicianResult = await client.query<{ fullName: string }>(
      `SELECT full_name AS "fullName"
       FROM users
       WHERE id = $1 AND role = 'technician' AND is_active = TRUE
       FOR UPDATE`,
      [body.assignedTo],
    );
    const technician = technicianResult.rows[0];
    if (!technician) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { error: "Choose an active technician." },
        { status: 400 },
      );
    }

    const assignmentChanged =
      complaint.assignedTo !== body.assignedTo;
    const priorityChanged = complaint.priority !== body.priority;
    const status =
      complaint.status === "submitted" ? "assigned" : complaint.status;
    const statusChanged = status !== complaint.status;

    if (statusChanged) {
      await transitionComplaintStatus(client, {
        complaintId: id,
        from: complaint.status,
        to: status,
        actorId: authorization.session.userId,
        notes: `Assigned to ${technician.fullName}.`,
      });
    }

    await client.query(
      `UPDATE complaints
       SET priority = $2,
           assigned_to = $3,
           assigned_by_id = CASE WHEN $4 THEN $5 ELSE assigned_by_id END,
           assigned_at = CASE
             WHEN $6 THEN COALESCE(assigned_at, NOW())
             ELSE assigned_at
           END
       WHERE id = $1`,
      [
        id,
        body.priority,
        body.assignedTo,
        assignmentChanged,
        authorization.session.userId,
        assignmentChanged || statusChanged,
      ],
    );

    if (priorityChanged) {
      await client.query(
        `INSERT INTO status_history (
           id, complaint_id, event_type, from_status, to_status, actor_id, notes, created_at
         )
         VALUES ($1, $2, 'priority_changed', $3, $4, $5, $6, NOW())`,
        [
          randomUUID(),
          id,
          complaint.status,
          status,
          authorization.session.userId,
          `Priority changed from ${complaint.priority ?? "not set"} to ${body.priority}.`,
        ],
      );
    }

    if (assignmentChanged && !statusChanged) {
      await client.query(
        `INSERT INTO status_history (
           id, complaint_id, event_type, from_status, to_status, actor_id, notes, created_at
         )
         VALUES ($1, $2, 'assigned', $3, $4, $5, $6, NOW())`,
        [
          randomUUID(),
          id,
          status,
          status,
          authorization.session.userId,
          `Assigned to ${technician.fullName}.`,
        ],
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;
    return NextResponse.json(
      {
        complaint: {
          id,
          status,
          priority: body.priority,
          assignedTo: body.assignedTo,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Could not roll back complaint assignment.", rollbackError);
      }
    }
    console.error("Could not save complaint assignment.", error);
    return NextResponse.json(
      { error: "Unable to save the assignment right now. Please try again." },
      { status: 500 },
    );
  } finally {
    client?.release();
  }
}
