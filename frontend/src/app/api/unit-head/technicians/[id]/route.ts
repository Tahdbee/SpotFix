import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { authorizeApiRequest, getDatabasePool } from "@/lib/auth";
import {
  isUuid,
  readTechnicianAccountFields,
} from "@/lib/technician-account-validation";

type TechnicianRouteContext = {
  params: Promise<{ id: string }>;
};

function isUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: TechnicianRouteContext,
) {
  const authorization = await authorizeApiRequest(request, ["unit_head"]);
  if (authorization.response) {
    return authorization.response;
  }

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Technician not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Enter valid technician details." },
      { status: 400 },
    );
  }

  if (
    typeof body === "object" &&
    body !== null &&
    !Array.isArray(body) &&
    "isActive" in body
  ) {
    if (typeof body.isActive !== "boolean") {
      return NextResponse.json(
        { error: "Choose whether the account should be active." },
        { status: 400 },
      );
    }

    let client: PoolClient | undefined;
    let transactionStarted = false;
    try {
      client = await getDatabasePool().connect();
      await client.query("BEGIN");
      transactionStarted = true;
      const technician = await client.query<{ id: string }>(
        `SELECT id
         FROM users
         WHERE id = $1 AND role = 'technician'
         FOR UPDATE`,
        [id],
      );
      if (!technician.rows[0]) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return NextResponse.json(
          { error: "Technician not found." },
          { status: 404 },
        );
      }

      if (!body.isActive) {
        const openAssignments = await client.query<{ count: number }>(
          `SELECT COUNT(*)::int AS count
           FROM complaints
           WHERE assigned_to = $1
             AND status IN ('assigned', 'in_progress')`,
          [id],
        );
        if ((openAssignments.rows[0]?.count ?? 0) > 0) {
          await client.query("ROLLBACK");
          transactionStarted = false;
          return NextResponse.json(
            {
              error:
                "Reassign this technician's open complaints before deactivating the account.",
            },
            { status: 409 },
          );
        }
      }

      await client.query(
        `UPDATE users
         SET is_active = $2, session_version = session_version + 1
         WHERE id = $1`,
        [id, body.isActive],
      );
      await client.query("COMMIT");
      transactionStarted = false;
      return NextResponse.json(
        { technician: { id, isActive: body.isActive } },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch (error) {
      if (client && transactionStarted) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Could not roll back technician status update.", rollbackError);
        }
      }
      console.error("Could not update technician account status.", error);
      return NextResponse.json(
        { error: "Unable to update the technician account right now." },
        { status: 500 },
      );
    } finally {
      client?.release();
    }
  }

  const account = readTechnicianAccountFields(body);
  if (!account.fields) {
    return NextResponse.json({ error: account.error }, { status: 400 });
  }

  let client: PoolClient | undefined;
  let transactionStarted = false;
  try {
    client = await getDatabasePool().connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const existingEmail = await client.query(
      `SELECT 1
       FROM users
       WHERE lower(email) = $1 AND id <> $2
       LIMIT 1`,
      [account.fields.email, id],
    );
    if (existingEmail.rows.length > 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    const user = await client.query<{ id: string }>(
      `UPDATE users
       SET full_name = $2, email = $3
       WHERE id = $1 AND role = 'technician'
       RETURNING id`,
      [id, account.fields.fullName, account.fields.email],
    );
    if (!user.rows[0]) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { error: "Technician not found." },
        { status: 404 },
      );
    }
    await client.query(
      `INSERT INTO technician_profiles (user_id, specialty)
       VALUES ($1, $2)
       ON CONFLICT (user_id) DO UPDATE
       SET specialty = EXCLUDED.specialty`,
      [id, account.fields.specialty],
    );
    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json(
      { technician: { id, ...account.fields } },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Could not roll back technician profile update.", rollbackError);
      }
    }
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }
    console.error("Could not update technician profile.", error);
    return NextResponse.json(
      { error: "Unable to update the technician profile right now." },
      { status: 500 },
    );
  } finally {
    client?.release();
  }
}
