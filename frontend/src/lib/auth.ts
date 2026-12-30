import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import { Pool } from "pg";

export const sessionCookieName = "spotfix_session";
const sessionLifetimeSeconds = 60 * 60 * 8;

export const roleDestinations = {
  reporter: "/student",
  technician: "/technician",
  unit_head: "/unit-head",
} as const;

export type UserRole = keyof typeof roleDestinations;

export type AuthSession = {
  userId: string;
  role: UserRole;
  sessionVersion: number;
  passwordChangeRequired: boolean;
};

type ApiAuthorization =
  | { session: AuthSession; response: null }
  | { session: null; response: NextResponse };

const globalForAuth = globalThis as typeof globalThis & {
  spotfixPool?: Pool;
};

export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(roleDestinations, value)
  );
}

function withVerifiedSsl(connectionString: string) {
  try {
    const url = new URL(connectionString);
    url.searchParams.set("sslmode", "verify-full");
    url.searchParams.delete("uselibpqcompat");
    return url.toString();
  } catch {
    return connectionString;
  }
}

export function getDatabasePool() {
  const rawConnectionString =
    process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;
  if (!rawConnectionString) {
    throw new Error("DATABASE_URL_POOLED or DATABASE_URL is not configured.");
  }

  if (!globalForAuth.spotfixPool) {
    globalForAuth.spotfixPool = new Pool({
      connectionString: withVerifiedSsl(rawConnectionString),
      max: 5,
    });
  }

  return globalForAuth.spotfixPool;
}

function getSessionSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || new TextEncoder().encode(secret).byteLength < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 bytes.");
  }

  return new TextEncoder().encode(secret);
}

export async function createSessionToken(
  userId: string,
  role: UserRole,
  sessionVersion = 0,
) {
  return new SignJWT({ role, sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${sessionLifetimeSeconds}s`)
    .sign(getSessionSecret());
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(sessionCookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionLifetimeSeconds,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(sessionCookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSession(): Promise<AuthSession | null> {
  const token = (await cookies()).get(sessionCookieName)?.value;
  return getSessionFromToken(token);
}

export async function getSessionFromToken(
  token: string | undefined,
): Promise<AuthSession | null> {
  if (!token) {
    return null;
  }

  const secret = getSessionSecret();
  let payload: JWTPayload;
  try {
    ({ payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    }));
  } catch {
    return null;
  }

  if (
    typeof payload.sub !== "string" ||
    !isUserRole(payload.role) ||
    typeof payload.sessionVersion !== "number" ||
    !Number.isSafeInteger(payload.sessionVersion)
  ) {
    return null;
  }

  const result = await getDatabasePool().query<{
    role: string;
    isActive: boolean;
    sessionVersion: number;
    passwordChangeRequired: boolean;
  }>(
    `SELECT
       role,
       is_active AS "isActive",
       session_version AS "sessionVersion",
       password_change_required AS "passwordChangeRequired"
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [payload.sub],
  );
  const user = result.rows[0];
  if (
    !user ||
    !user.isActive ||
    user.role !== payload.role ||
    user.sessionVersion !== payload.sessionVersion
  ) {
    return null;
  }

  return {
    userId: payload.sub,
    role: payload.role,
    sessionVersion: user.sessionVersion,
    passwordChangeRequired: user.passwordChangeRequired,
  };
}

export async function requirePageRole(role: UserRole) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (session.role !== role) {
    redirect(roleDestinations[session.role]);
  }

  if (session.role === "technician" && session.passwordChangeRequired) {
    redirect("/technician/change-password");
  }

  return session;
}

export async function authorizeApiRequest(
  request: NextRequest,
  allowedRoles?: readonly UserRole[],
  options: { allowPasswordChange?: boolean } = {},
): Promise<ApiAuthorization> {
  const token = request.cookies.get(sessionCookieName)?.value;
  const session = await getSessionFromToken(token);

  if (!session) {
    return {
      session: null,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      session: null,
      response: NextResponse.json(
        { error: "You do not have permission to access this resource." },
        { status: 403 },
      ),
    };
  }

  if (
    session.role === "technician" &&
    session.passwordChangeRequired &&
    !options.allowPasswordChange
  ) {
    return {
      session: null,
      response: NextResponse.json(
        {
          error: "Change your temporary password before continuing.",
          code: "password_change_required",
        },
        { status: 403 },
      ),
    };
  }

  return { session, response: null };
}

export function isLoginRequestBody(
  value: unknown,
): value is { email: string; password: string } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const body = value as Record<string, unknown>;
  return typeof body.email === "string" && typeof body.password === "string";
}
