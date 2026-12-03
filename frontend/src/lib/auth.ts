import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify, SignJWT } from "jose";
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

export function getDatabasePool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!globalForAuth.spotfixPool) {
    globalForAuth.spotfixPool = new Pool({
      connectionString,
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

export async function createSessionToken(userId: string, role: UserRole) {
  return new SignJWT({ role })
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
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    if (typeof payload.sub !== "string" || !isUserRole(payload.role)) {
      return null;
    }

    return { userId: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

export async function requirePageRole(role: UserRole) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (session.role !== role) {
    redirect(roleDestinations[session.role]);
  }

  return session;
}

export async function authorizeApiRequest(
  request: NextRequest,
  allowedRoles?: readonly UserRole[],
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
