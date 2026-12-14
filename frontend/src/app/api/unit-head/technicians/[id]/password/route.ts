import { hash } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { authorizeApiRequest, getDatabasePool } from "@/lib/auth";
import {
  isUuid,
  isValidTechnicianPassword,
} from "@/lib/technician-account-validation";

type TechnicianPasswordRouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  request: NextRequest,
  { params }: TechnicianPasswordRouteContext,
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
      { error: "Enter a valid temporary password." },
      { status: 400 },
    );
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

  try {
    const passwordHash = await hash(password, 12);
    const result = await getDatabasePool().query<{ id: string }>(
      `UPDATE users
       SET password_hash = $2,
           password_change_required = TRUE,
           session_version = session_version + 1
       WHERE id = $1 AND role = 'technician'
       RETURNING id`,
      [id, passwordHash],
    );
    if (!result.rows[0]) {
      return NextResponse.json(
        { error: "Technician not found." },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { message: "Temporary password updated. It must be changed at next sign-in." },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not reset technician password.", error);
    return NextResponse.json(
      { error: "Unable to reset the technician password right now." },
      { status: 500 },
    );
  }
}
