import { del } from "@vercel/blob";
import {
  handleUpload,
  type HandleUploadBody,
} from "@vercel/blob/client";
import { NextRequest, NextResponse } from "next/server";
import { authorizeApiRequest, getDatabasePool } from "@/lib/auth";
import {
  isOwnedComplaintPhotoPathname,
  maxComplaintPhotoCount,
  maxComplaintPhotoSizeBytes,
} from "@/lib/complaint-photos";

function isHandleUploadBody(value: unknown): value is HandleUploadBody {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    !("type" in value) ||
    !("payload" in value) ||
    typeof value.payload !== "object" ||
    value.payload === null ||
    Array.isArray(value.payload)
  ) {
    return false;
  }

  return (
    value.type === "blob.generate-client-token" ||
    value.type === "blob.upload-completed"
  );
}

function isDeleteBody(value: unknown): value is { pathnames: string[] } {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    !("pathnames" in value) ||
    !Array.isArray(value.pathnames)
  ) {
    return false;
  }

  return value.pathnames.every((pathname) => typeof pathname === "string");
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid photo upload request." },
      { status: 400 },
    );
  }
  if (!isHandleUploadBody(body)) {
    return NextResponse.json(
      { error: "Invalid photo upload request." },
      { status: 400 },
    );
  }

  let reporterId: string | null = null;
  if (body.type === "blob.generate-client-token") {
    const authorization = await authorizeApiRequest(request, ["reporter"]);
    if (authorization.response) {
      return authorization.response;
    }
    reporterId = authorization.session.userId;
  }

  try {
    const response = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (
          !reporterId ||
          !isOwnedComplaintPhotoPathname(pathname, reporterId)
        ) {
          throw new Error("You may only upload photos for your own reports.");
        }

        return {
          allowedContentTypes: ["image/jpeg", "image/png"],
          maximumSizeInBytes: maxComplaintPhotoSizeBytes,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(response);
  } catch (error) {
    console.error("Could not authorize complaint photo upload.", error);
    return NextResponse.json(
      { error: "Unable to upload this photo. Please try again." },
      { status: 400 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const authorization = await authorizeApiRequest(request, ["reporter"]);
  if (authorization.response) {
    return authorization.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid photo cleanup request." },
      { status: 400 },
    );
  }
  if (
    !isDeleteBody(body) ||
    body.pathnames.length === 0 ||
    body.pathnames.length > maxComplaintPhotoCount ||
    new Set(body.pathnames).size !== body.pathnames.length ||
    !body.pathnames.every((pathname) =>
      isOwnedComplaintPhotoPathname(pathname, authorization.session.userId),
    )
  ) {
    return NextResponse.json(
      { error: "Invalid photo cleanup request." },
      { status: 400 },
    );
  }

  try {
    const referencedPhotos = await getDatabasePool().query(
      `SELECT 1
       FROM complaint_attachments
       WHERE file_url = ANY($1::text[])
       UNION ALL
       SELECT 1
       FROM complaints
       WHERE photo_url = ANY($1::text[])
       LIMIT 1`,
      [body.pathnames],
    );
    if (referencedPhotos.rowCount) {
      return NextResponse.json(
        { error: "Photos attached to complaints cannot be removed." },
        { status: 409 },
      );
    }

    await del(body.pathnames);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Could not clean up uploaded complaint photos.", error);
    return NextResponse.json(
      { error: "Could not remove the temporary photo upload." },
      { status: 500 },
    );
  }
}
