import { randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import {
  createSessionToken,
  getDatabasePool,
  roleDestinations,
  setSessionCookie,
} from "@/lib/auth";

type RegistrationRequestBody = {
  fullName: string;
  email: string;
  password: string;
};

function isRegistrationRequestBody(
  value: unknown,
): value is RegistrationRequestBody {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const body = value as Record<string, unknown>;
  return (
    typeof body.fullName === "string" &&
    typeof body.email === "string" &&
    typeof body.password === "string"
  );
}

function invalidRegistrationResponse() {
  return NextResponse.json(
    {
      error:
        "Enter your full name, a valid university email, and a password of at least 8 characters.",
    },
    { status: 400 },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalidRegistrationResponse();
  }

  if (!isRegistrationRequestBody(body)) {
    return invalidRegistrationResponse();
  }

  const fullName = body.fullName.trim();
  const email = body.email.trim().toLowerCase();
  const allowedUniversityEmail = /^[^\s@]+@(?:student\.)?president\.ac\.id$/i.test(email);
  const password = body.password;

  if (
    fullName.length === 0 ||
    fullName.length > 120 ||
    /[\u0000-\u001f\u007f]/.test(fullName) ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !allowedUniversityEmail ||
    password.length < 8 ||
    password.length > 1024
  ) {
    return invalidRegistrationResponse();
  }

  try {
    const pool = getDatabasePool();
    const existing = await pool.query(
      "SELECT 1 FROM users WHERE lower(email) = $1 LIMIT 1",
      [email],
    );
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 },
      );
    }

    const userId = randomUUID();
    const role = "reporter" as const;
    const passwordHash = await hash(password, 12);
    const token = await createSessionToken(userId, role);
    const result = await pool.query<{ id: string }>(
      `INSERT INTO users (id, full_name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [userId, fullName, email, passwordHash, role],
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 },
      );
    }

    const response = NextResponse.json(
      {
        user: { id: userId, role },
        redirectTo: roleDestinations[role],
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      },
    );
    setSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error("Registration request failed.", error);
    return NextResponse.json(
      { error: "Unable to create your account right now. Please try again." },
      { status: 500 },
    );
  }
}
