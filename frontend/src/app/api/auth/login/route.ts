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
import {
  formatLoginLockoutDuration,
  getLoginFailureState,
} from "@/lib/login-lockout";

type UserRecord = QueryResultRow & {
  id: string;
  role: string;
  password_hash: string;
  sessionVersion: number;
  passwordChangeRequired: boolean;
  failedLoginAttempts: number;
  lockedUntil: Date | null;
  isLocked: boolean;
  lockoutSecondsRemaining: number | null;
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
  const allowedUniversityEmail = /^[^\s@]+@(?:student\.)?president\.ac\.id$/i.test(email);
  const password = body.password;
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !allowedUniversityEmail ||
    password.length === 0 ||
    password.length > 1024
  ) {
    return NextResponse.json(
      { error: "Enter a valid email address and password." },
      { status: 400 },
    );
  }

  try {
    const client = await getDatabasePool().connect();
    let transactionStarted = false;
    let user: UserRecord | undefined;
    let invalidCredentials = false;
    let accountLocked = false;
    let lockoutSecondsRemaining: number | null = null;
    try {
      await client.query("BEGIN");
      transactionStarted = true;

      const result = await client.query<UserRecord>(
        `SELECT
           id,
           role,
           password_hash,
           session_version AS "sessionVersion",
           password_change_required AS "passwordChangeRequired",
           failed_login_attempts AS "failedLoginAttempts",
           locked_until AS "lockedUntil",
           COALESCE(locked_until > CURRENT_TIMESTAMP, FALSE) AS "isLocked",
           CASE
             WHEN locked_until > CURRENT_TIMESTAMP
               THEN GREATEST(
                 1,
                 CEIL(EXTRACT(EPOCH FROM (locked_until - CURRENT_TIMESTAMP)))
               )::integer
           END AS "lockoutSecondsRemaining"
         FROM users
         WHERE lower(email) = $1 AND is_active = TRUE
         LIMIT 2
         FOR UPDATE`,
        [email],
      );

      user = result.rows[0];
      if (result.rows.length !== 1 || !user || !isUserRole(user.role)) {
        invalidCredentials = true;
      } else if (user.isLocked) {
        accountLocked = true;
        lockoutSecondsRemaining = user.lockoutSecondsRemaining;
      } else if (!(await compare(password, user.password_hash))) {
        const failureState = getLoginFailureState(user.failedLoginAttempts);
        await client.query(
          `UPDATE users
           SET failed_login_attempts = $2,
               locked_until = CASE
                 WHEN $3::integer IS NOT NULL
                   THEN CURRENT_TIMESTAMP + ($3 * INTERVAL '1 second')
                 ELSE locked_until
               END
           WHERE id = $1`,
          [
            user.id,
            failureState.failedLoginAttempts,
            failureState.lockoutSeconds,
          ],
        );
        accountLocked = failureState.lockoutSeconds !== null;
        lockoutSecondsRemaining = failureState.lockoutSeconds;
        invalidCredentials = !accountLocked;
      } else {
        await client.query(
          `UPDATE users
           SET failed_login_attempts = 0, locked_until = NULL
           WHERE id = $1`,
          [user.id],
        );
      }

      await client.query("COMMIT");
      transactionStarted = false;
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          console.error("Could not roll back login attempt.", rollbackError);
        }
      }
      throw error;
    } finally {
      client.release();
    }

    if (accountLocked) {
      if (lockoutSecondsRemaining === null) {
        throw new Error("Locked account is missing its remaining lockout duration.");
      }

      return NextResponse.json(
        {
          error: `Too many sign-in attempts. Try again in ${formatLoginLockoutDuration(
            lockoutSecondsRemaining,
          )}.`,
        },
        {
          status: 429,
          headers: {
            "Cache-Control": "no-store",
            "Retry-After": String(lockoutSecondsRemaining),
          },
        },
      );
    }

    if (invalidCredentials || !user || !isUserRole(user.role)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    const token = await createSessionToken(user.id, user.role, user.sessionVersion);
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
