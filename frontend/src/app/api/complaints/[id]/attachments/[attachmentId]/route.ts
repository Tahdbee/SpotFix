import { get, BlobNotFoundError } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import type { QueryResultRow } from "pg";
import { authorizeApiRequest, getDatabasePool } from "@/lib/auth";
import { canViewComplaintPhoto } from "@/lib/complaint-photo-access";
import { complaintPhotoMimeTypes } from "@/lib/complaint-photos";

type ComplaintPhotoRouteContext = {
  params: Promise<{ id: string; attachmentId: string }>;
};

type ComplaintPhotoRow = QueryResultRow & {
  pathname: string;
  mimeType: string;
  reporterId: string;
  technicianId: string | null;
};

const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function GET(
  request: NextRequest,
  { params }: ComplaintPhotoRouteContext,
) {
  const authorization = await authorizeApiRequest(request, [
    "reporter",
    "technician",
    "unit_head",
  ]);
  if (authorization.response) {
    return authorization.response;
  }

  const { id, attachmentId } = await params;
  if (!uuidPattern.test(id) || !uuidPattern.test(attachmentId)) {
    return new NextResponse("Photo not found.", { status: 404 });
  }

  try {
    const result = await getDatabasePool().query<ComplaintPhotoRow>(
      `SELECT
         attachments.file_url AS pathname,
         attachments.mime_type AS "mimeType",
         complaints.reporter_id AS "reporterId",
         complaints.assigned_to AS "technicianId"
       FROM complaint_attachments AS attachments
       JOIN complaints ON complaints.id = attachments.complaint_id
       WHERE complaints.id = $1 AND attachments.id = $2
       LIMIT 1`,
      [id, attachmentId],
    );
    const photo = result.rows[0];
    if (!photo) {
      return new NextResponse("Photo not found.", { status: 404 });
    }
    if (
      !canViewComplaintPhoto(
        authorization.session.role,
        authorization.session.userId,
        photo.reporterId,
        photo.technicianId,
      )
    ) {
      return new NextResponse("Photo not found.", { status: 404 });
    }

    const blob = await get(photo.pathname, { access: "private" });
    if (
      !blob ||
      blob.statusCode !== 200 ||
      !complaintPhotoMimeTypes.some(
        (mimeType) => mimeType === blob.blob.contentType,
      ) ||
      blob.blob.contentType !== photo.mimeType
    ) {
      return new NextResponse("Photo not found.", { status: 404 });
    }

    return new NextResponse(blob.stream, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": blob.blob.contentType,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof BlobNotFoundError) {
      return new NextResponse("Photo not found.", { status: 404 });
    }
    console.error("Could not load complaint photo.", error);
    return NextResponse.json(
      { error: "Unable to load this photo right now. Please try again." },
      { status: 500 },
    );
  }
}
