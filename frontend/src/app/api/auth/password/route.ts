import { hash } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import {
  authorizeApiRequest,
  createSessionToken,
  getDatabasePool,
  setSessionCookie,
} from "@/lib/auth";
import { isValidTechnicianPassword } from "@/lib/technician-account-validation";

export async function POST(request: NextRequest) {
  const authorization = await authorizeApiRequest(
    request,
    ["technician"],
    { allowPasswordChange: true },
  );
  if (authorization.response) {
    return authorization.response;
  }
  if (
    !authorization.session.passwordChangeRequired ||
    authorization.session.role !== "technician"
  ) {
    return NextResponse.json(
      { error: "A temporary password change is not required." },
      { status: 409 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Enter and confirm a valid new password." },
      { status: 400 },
    );
  }
  const newPassword =
    typeof body === "object" && body !== null && "newPassword" in body
      ? body.newPassword
      : undefined;
  const confirmPassword =
    typeof body === "object" && body !== null && "confirmPassword" in body
      ? body.confirmPassword
      : undefined;
  if (!isValidTechnicianPassword(newPassword)) {
    return NextResponse.json(
      { error: "Your password must be 12–72 UTF-8 bytes." },
      { status: 400 },
    );
  }
  if (newPassword !== confirmPassword) {
    return NextResponse.json(
      { error: "The passwords do not match." },
      { status: 400 },
    );
  }

  try {
    const passwordHash = await hash(newPassword, 12);
    const result = await getDatabasePool().query<{ sessionVersion: number }>(
      `UPDATE users
       SET password_hash = $3,
           password_change_required = FALSE,
           session_version = session_version + 1
       WHERE id = $1
         AND role = 'technician'
         AND is_active = TRUE
         AND password_change_required = TRUE
         AND session_version = $2
       RETURNING session_version AS "sessionVersion"`,
      [authorization.session.userId, authorization.session.sessionVersion, passwordHash],
    );
    const updatedUser = result.rows[0];
    if (!updatedUser) {
      return NextResponse.json(
        { error: "Your sign-in has expired. Sign in again with your latest temporary password." },
        { status: 409 },
      );
    }

    const token = await createSessionToken(
      authorization.session.userId,
      authorization.session.role,
      updatedUser.sessionVersion,
    );
    const response = NextResponse.json(
      { message: "Password changed successfully." },
      { headers: { "Cache-Control": "no-store" } },
    );
    setSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error("Could not change temporary technician password.", error);
    return NextResponse.json(
      { error: "Unable to change your password right now. Please try again." },
      { status: 500 },
    );
  }
}
