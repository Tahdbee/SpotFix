import { randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { authorizeApiRequest, getDatabasePool } from "@/lib/auth";
import {
  isValidTechnicianPassword,
  readTechnicianAccountFields,
} from "@/lib/technician-account-validation";

type CreatedTechnician = {
  id: string;
  fullName: string;
  email: string;
  specialty: string;
  isActive: boolean;
  totalComplaints: number;
  openComplaints: number;
  completedComplaints: number;
  categoryCounts: { category: string; count: number }[];
};

function isUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}

export async function POST(request: NextRequest) {
  const authorization = await authorizeApiRequest(request, ["unit_head"]);
  if (authorization.response) {
    return authorization.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Enter the technician's account details." },
      { status: 400 },
    );
  }

  const account = readTechnicianAccountFields(body);
  if (!account.fields) {
    return NextResponse.json({ error: account.error }, { status: 400 });
  }
  const password =
    typeof body === "object" && body !== null && "password" in body
      ? body.password
      : undefined;
  const confirmPassword =
    typeof body === "object" && body !== null && "confirmPassword" in body
      ? body.confirmPassword
      : undefined;
  if (!isValidTechnicianPassword(password) || password !== confirmPassword) {
    return NextResponse.json(
      {
        error:
          "Enter matching temporary passwords between 12 and 72 UTF-8 bytes.",
      },
      { status: 400 },
    );
  }

  const id = randomUUID();
  let client: PoolClient | undefined;
  let transactionStarted = false;
  try {
    const passwordHash = await hash(password, 12);
    client = await getDatabasePool().connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const existing = await client.query(
      "SELECT 1 FROM users WHERE lower(email) = $1 LIMIT 1",
      [account.fields.email],
    );
    if (existing.rows.length > 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    const user = await client.query<{ id: string }>(
      `INSERT INTO users (
         id, full_name, email, password_hash, password_change_required,
         session_version, role, is_active
       )
       VALUES ($1, $2, $3, $4, TRUE, 0, 'technician', TRUE)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [
        id,
        account.fields.fullName,
        account.fields.email,
        passwordHash,
      ],
    );
    if (!user.rows[0]) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    await client.query(
      `INSERT INTO technician_profiles (user_id, specialty)
       VALUES ($1, $2)`,
      [id, account.fields.specialty],
    );
    await client.query("COMMIT");
    transactionStarted = false;

    const technician: CreatedTechnician = {
      ...account.fields,
      id,
      isActive: true,
      totalComplaints: 0,
      openComplaints: 0,
      completedComplaints: 0,
      categoryCounts: [],
    };
    return NextResponse.json({ technician }, { status: 201 });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Could not roll back technician creation.", rollbackError);
      }
    }
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }
    console.error("Could not create technician account.", error);
    return NextResponse.json(
      { error: "Unable to create the technician account right now." },
      { status: 500 },
    );
  } finally {
    client?.release();
  }
}
