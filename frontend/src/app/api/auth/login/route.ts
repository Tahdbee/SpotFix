import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import type { QueryResultRow } from "pg";
import {
  createSessionToken,
  getDatabasePool,
  isLoginRequestBody,
  isUserRole,
  roleDestinations,
  setSessionCookie,
} from "@/lib/auth";

type UserRecord = QueryResultRow & {
  id: string;
  role: string;
  password_hash: string;
  sessionVersion: number;
  passwordChangeRequired: boolean;
};

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Enter a valid email address and password." },
      { status: 400 },
    );
  }

  if (!isLoginRequestBody(body)) {
    return NextResponse.json(
      { error: "Enter a valid email address and password." },
      { status: 400 },
    );
  }

  const email = body.email.trim().toLowerCase();
  const password = body.password;
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length === 0 ||
    password.length > 1024
  ) {
    return NextResponse.json(
      { error: "Enter a valid email address and password." },
      { status: 400 },
    );
  }

  try {
    const result = await getDatabasePool().query<UserRecord>(
      `SELECT id, role, password_hash,
              session_version AS "sessionVersion",
              password_change_required AS "passwordChangeRequired"
       FROM users
       WHERE lower(email) = $1 AND is_active = TRUE
       LIMIT 2`,
      [email],
    );

    const user = result.rows[0];
    if (
      result.rows.length !== 1 ||
      !user ||
      !isUserRole(user.role) ||
      !(await compare(password, user.password_hash))
    ) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    const token = await createSessionToken(
      user.id,
      user.role,
      user.sessionVersion,
    );
    const redirectTo =
      user.role === "technician" && user.passwordChangeRequired
        ? "/technician/change-password"
        : roleDestinations[user.role];
    const response = NextResponse.json(
      {
        user: { id: user.id, role: user.role },
        redirectTo,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
    setSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error("Login request failed.", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 },
    );
  }
}
