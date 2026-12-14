import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  failedLoginAttempts: 0,
  lockedUntil: null as Date | null,
  lastLockoutSeconds: null as number | null,
  query: vi.fn(),
  connect: vi.fn(),
  compare: vi.fn(),
  createSessionToken: vi.fn(),
  setSessionCookie: vi.fn(),
}));

vi.mock("bcryptjs", () => ({
  compare: state.compare,
}));

vi.mock("@/lib/auth", () => ({
  createSessionToken: state.createSessionToken,
  getDatabasePool: () => ({ connect: state.connect }),
  isLoginRequestBody: (body: unknown) =>
    typeof body === "object" &&
    body !== null &&
    "email" in body &&
    "password" in body,
  isUserRole: (role: unknown) => role === "reporter",
  roleDestinations: { reporter: "/student" },
  setSessionCookie: state.setSessionCookie,
}));

vi.mock("@/lib/login-lockout", () => ({
  formatLoginLockoutDuration: (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes === 0) return `${seconds} second${seconds === 1 ? "" : "s"}`;
    if (remainingSeconds === 0) {
      return `${minutes} minute${minutes === 1 ? "" : "s"}`;
    }
    return `${minutes} minute${minutes === 1 ? "" : "s"} ${remainingSeconds} second${remainingSeconds === 1 ? "" : "s"}`;
  },
  getLoginFailureState: (failedLoginAttempts: number) => {
    const nextFailedLoginAttempts = Math.min(failedLoginAttempts + 1, 11);
    return {
      failedLoginAttempts: nextFailedLoginAttempts,
      lockoutSeconds:
        nextFailedLoginAttempts < 6
          ? null
          : Math.min(30 * 2 ** (nextFailedLoginAttempts - 6), 15 * 60),
    };
  },
}));

import { POST } from "./route";

function loginRequest(password: string) {
  return new Request("http://localhost/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "reporter@president.ac.id", password }),
  });
}

describe("login API lockout", () => {
  beforeEach(() => {
    state.failedLoginAttempts = 0;
    state.lockedUntil = null;
    state.lastLockoutSeconds = null;
    state.query.mockReset();
    state.connect.mockReset();
    state.compare.mockReset();
    state.createSessionToken.mockReset();
    state.setSessionCookie.mockReset();

    state.compare.mockImplementation(async (password: string) => {
      return password === "correct-password";
    });
    state.createSessionToken.mockResolvedValue("session-token");
    state.connect.mockResolvedValue({
      query: state.query,
      release: vi.fn(),
    });
    state.query.mockImplementation(
      async (sql: string, values: unknown[] = []) => {
        if (sql.includes("SELECT")) {
          return {
            rows: [
              {
                id: "reporter-1",
                role: "reporter",
                password_hash: "stored-hash",
                sessionVersion: 0,
                passwordChangeRequired: false,
                failedLoginAttempts: state.failedLoginAttempts,
                lockedUntil: state.lockedUntil,
                isLocked:
                  state.lockedUntil !== null &&
                  state.lockedUntil.getTime() > Date.now(),
                lockoutSecondsRemaining:
                  state.lockedUntil !== null &&
                  state.lockedUntil.getTime() > Date.now()
                    ? Math.max(
                        1,
                        Math.ceil(
                          (state.lockedUntil.getTime() - Date.now()) / 1000,
                        ),
                      )
                    : null,
              },
            ],
          };
        }

        if (sql.includes("SET failed_login_attempts = $2")) {
          const failedLoginAttempts = values[1];
          const lockoutSeconds = values[2];
          if (typeof failedLoginAttempts !== "number") {
            throw new Error("Missing failed login count in mock database query.");
          }
          if (lockoutSeconds !== null && typeof lockoutSeconds !== "number") {
            throw new Error("Invalid lockout duration in mock database query.");
          }

          state.failedLoginAttempts = failedLoginAttempts;
          state.lastLockoutSeconds = lockoutSeconds;
          if (typeof lockoutSeconds === "number") {
            state.lockedUntil = new Date(Date.now() + lockoutSeconds * 1000);
          }
          return { rows: [{ failedLoginAttempts: state.failedLoginAttempts }] };
        }

        if (sql.includes("failed_login_attempts = 0")) {
          state.failedLoginAttempts = 0;
          state.lockedUntil = null;
          state.lastLockoutSeconds = null;
        }

        return { rows: [] };
      },
    );
  });

  it("starts at 30 seconds on the sixth failure and doubles after expiry", async () => {
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const response = await POST(loginRequest("wrong-password"));
      expect(response.status).toBe(401);
    }

    const sixthResponse = await POST(loginRequest("wrong-password"));
    expect(sixthResponse.status).toBe(429);
    expect(state.failedLoginAttempts).toBe(6);
    expect(state.lastLockoutSeconds).toBe(30);
    expect(state.lockedUntil).not.toBeNull();
    expect(sixthResponse.headers.get("Retry-After")).toBe("30");
    expect((await sixthResponse.json()).error).toContain("30 seconds");

    state.lockedUntil = new Date(Date.now() - 1);
    const seventhResponse = await POST(loginRequest("wrong-password"));
    expect(seventhResponse.status).toBe(429);
    expect(state.failedLoginAttempts).toBe(7);
    expect(state.lastLockoutSeconds).toBe(60);
    expect(seventhResponse.headers.get("Retry-After")).toBe("60");
    expect((await seventhResponse.json()).error).toContain("1 minute");
  });

  it("rejects a correct password during lockout and resets after expiry", async () => {
    state.failedLoginAttempts = 6;
    state.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);

    const lockedResponse = await POST(loginRequest("correct-password"));
    expect(lockedResponse.status).toBe(429);
    expect(state.compare).not.toHaveBeenCalled();
    expect(lockedResponse.headers.get("Retry-After")).toBeTruthy();
    expect((await lockedResponse.json()).error).toMatch(/Try again in .+\./);

    state.lockedUntil = new Date(Date.now() - 1);
    const successResponse = await POST(loginRequest("correct-password"));
    expect(successResponse.status).toBe(200);
    expect(state.failedLoginAttempts).toBe(0);
    expect(state.lockedUntil).toBeNull();
  });
});
