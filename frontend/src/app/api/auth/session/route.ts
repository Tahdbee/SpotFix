import { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const authorization = await authorizeApiRequest(request);
  if (authorization.response) {
    return authorization.response;
  }

  return NextResponse.json(
    { user: authorization.session },
    { headers: { "Cache-Control": "no-store" } },
  );
}
