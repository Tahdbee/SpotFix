import { randomUUID } from "node:crypto";
import { BlobNotFoundError, get } from "@vercel/blob";
import { NextResponse, type NextRequest } from "next/server";
import type { PoolClient } from "pg";
import { authorizeApiRequest, getDatabasePool } from "@/lib/auth";
import { defaultComplaintCategories } from "@/lib/complaint-categories";
import {
  complaintPhotoMimeTypes,
  getComplaintPhotoMimeTypeFromHeader,
  isOwnedComplaintPhotoPathname,
  maxComplaintPhotoCount,
  maxComplaintPhotoSizeBytes,
  sanitizeComplaintPhotoFileName,
  type ComplaintPhotoReference,
} from "@/lib/complaint-photos";
import { listUnitHeadComplaints } from "@/lib/unit-head-complaints";

type ComplaintRequestBody = {
  category: string;
  building: string;
  room: string;
  description: string;
  photoUrl?: string;
  photos?: ComplaintPhotoReference[];
};

type VerifiedComplaintPhoto = ComplaintPhotoReference & {
  mimeType: (typeof complaintPhotoMimeTypes)[number];
  fileSizeBytes: number;
};

class InvalidComplaintPhotoError extends Error {}

function isComplaintPhotoReference(
  value: unknown,
): value is ComplaintPhotoReference {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const photo = value as Record<string, unknown>;
  return (
    typeof photo.pathname === "string" &&
    typeof photo.fileName === "string"
  );
}

function isComplaintRequestBody(
  value: unknown,
): value is ComplaintRequestBody {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const body = value as Record<string, unknown>;
  return (
    typeof body.category === "string" &&
    typeof body.building === "string" &&
    typeof body.room === "string" &&
    typeof body.description === "string" &&
    (body.photoUrl === undefined || typeof body.photoUrl === "string") &&
    (body.photos === undefined ||
      (Array.isArray(body.photos) && body.photos.every(isComplaintPhotoReference)))
  );
}

async function parseComplaintRequestBody(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    return request.json();
  }

  const formData = await request.formData();
  const photoValue = formData.get("photos");
  if (photoValue !== null && typeof photoValue !== "string") {
    throw new Error("Photos must be uploaded before submitting the complaint.");
  }
  const photos =
    typeof photoValue === "string" ? JSON.parse(photoValue) : undefined;

  return {
    category: formData.get("category"),
    building: formData.get("building"),
    room: formData.get("room"),
    description: formData.get("description"),
    photoUrl: formData.get("photoUrl") ?? undefined,
    photos,
  };
}

async function inspectComplaintPhoto(
  photo: ComplaintPhotoReference,
  reporterId: string,
): Promise<VerifiedComplaintPhoto> {
  if (
    !isOwnedComplaintPhotoPathname(photo.pathname, reporterId) ||
    !photo.fileName.trim() ||
    photo.fileName.length > 255
  ) {
    throw new InvalidComplaintPhotoError("Choose valid complaint photos.");
  }

  let blob;
  try {
    blob = await get(photo.pathname, { access: "private" });
  } catch (error) {
    if (error instanceof BlobNotFoundError) {
      throw new InvalidComplaintPhotoError(
        "A photo upload could not be found. Please choose it again.",
      );
    }
    throw error;
  }

  if (
    !blob ||
    blob.statusCode !== 200 ||
    blob.blob.size <= 0 ||
    blob.blob.size > maxComplaintPhotoSizeBytes ||
    !complaintPhotoMimeTypes.some(
      (mimeType) => mimeType === blob.blob.contentType,
    )
  ) {
    throw new InvalidComplaintPhotoError(
      "Each photo must be a JPG or PNG no larger than 5 MB.",
    );
  }

  const reader = blob.stream.getReader();
  const header = new Uint8Array(8);
  let bytesRead = 0;
  try {
    while (bytesRead < header.length) {
      const { value, done } = await reader.read();
      if (done) break;
      const copyLength = Math.min(value.length, header.length - bytesRead);
      header.set(value.subarray(0, copyLength), bytesRead);
      bytesRead += copyLength;
    }
  } finally {
    await reader.cancel();
    reader.releaseLock();
  }

  const detectedMimeType = getComplaintPhotoMimeTypeFromHeader(
    header.subarray(0, bytesRead),
  );
  if (!detectedMimeType || detectedMimeType !== blob.blob.contentType) {
    throw new InvalidComplaintPhotoError(
      "Photo content must match its JPG or PNG file type.",
    );
  }

  return {
    pathname: blob.blob.pathname,
    fileName: sanitizeComplaintPhotoFileName(photo.fileName),
    mimeType: detectedMimeType,
    fileSizeBytes: blob.blob.size,
  };
}

function invalidBodyResponse() {
  return NextResponse.json(
    {
      error: "Enter a category, building, room or area, and issue description.",
    },
    { status: 400 },
  );
}

export async function GET(request: NextRequest) {
  const authorization = await authorizeApiRequest(request, ["unit_head"]);
  if (authorization.response) {
    return authorization.response;
  }

  try {
    const complaints = await listUnitHeadComplaints();
    return NextResponse.json(
      { complaints },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not load campus complaints.", error);
    return NextResponse.json(
      { error: "Unable to load complaints right now. Please try again." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const authorization = await authorizeApiRequest(request, ["reporter"]);
  if (authorization.response) {
    return authorization.response;
  }

  let body: unknown;
  try {
    body = await parseComplaintRequestBody(request);
  } catch {
    return invalidBodyResponse();
  }

  if (!isComplaintRequestBody(body)) {
    return invalidBodyResponse();
  }

  const building = body.building.trim();
  const room = body.room.trim();
  const categoryName = body.category.trim();
  const description = body.description.trim();
  const photoUrl = body.photoUrl?.trim() || null;
  const photos = body.photos ?? [];
  const fieldErrors: Partial<
    Record<
      "category" | "building" | "room" | "description" | "photoUrl" | "photos",
      string
    >
  > = {};

  if (!categoryName || categoryName.length > 100) {
    fieldErrors.category = "Choose a valid complaint category.";
  }
  if (!building || building.length > 120) {
    fieldErrors.building = "Enter a building name up to 120 characters.";
  }
  if (!room || room.length > 120) {
    fieldErrors.room = "Enter a room or area up to 120 characters.";
  }
  if (description.length < 10 || description.length > 2000) {
    fieldErrors.description =
      "Describe the issue in 10 to 2000 characters.";
  }
  if (photoUrl) {
    try {
      const parsedPhotoUrl = new URL(photoUrl);
      if (
        !["http:", "https:"].includes(parsedPhotoUrl.protocol) ||
        photoUrl.length > 2048
      ) {
        throw new Error("Invalid photo URL.");
      }
    } catch {
      fieldErrors.photoUrl = "Enter a valid http or https photo URL.";
    }
  }
  if (photos.length === 0) {
    fieldErrors.photos = "At least one photo is required.";
  } else if (
    photos.length > maxComplaintPhotoCount ||
    new Set(photos.map((photo) => photo.pathname)).size !== photos.length ||
    photos.some(
      (photo) =>
        !isOwnedComplaintPhotoPathname(
          photo.pathname,
          authorization.session.userId,
        ),
    )
  ) {
    fieldErrors.photos = "Choose no more than 3 valid uploaded photos.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return NextResponse.json(
      { error: "Check the highlighted fields and try again.", fieldErrors },
      { status: 400 },
    );
  }

  const verifiedPhotos: VerifiedComplaintPhoto[] = [];
  try {
    for (const photo of photos) {
      verifiedPhotos.push(
        await inspectComplaintPhoto(photo, authorization.session.userId),
      );
    }
  } catch (error) {
    if (error instanceof InvalidComplaintPhotoError) {
      return NextResponse.json(
        {
          error: "Check the selected photos and try again.",
          fieldErrors: { photos: error.message },
        },
        { status: 400 },
      );
    }
    console.error("Could not verify uploaded complaint photos.", error);
    return NextResponse.json(
      { error: "Unable to verify the uploaded photos. Please try again." },
      { status: 500 },
    );
  }

  let client: PoolClient | undefined;
  let transactionStarted = false;
  try {
    client = await getDatabasePool().connect();
    await client.query("BEGIN");
    transactionStarted = true;

    let category = await client.query<{ id: number }>(
      "SELECT id FROM categories WHERE name = $1",
      [categoryName],
    );
    if (
      category.rows.length === 0 &&
      defaultComplaintCategories.some(
        (defaultCategory) => defaultCategory === categoryName,
      )
    ) {
      category = await client.query<{ id: number }>(
        `INSERT INTO categories (name)
         VALUES ($1)
         ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [categoryName],
      );
    }

    if (category.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json(
        {
          error: "That category is no longer available. Choose another one.",
          fieldErrors: { category: "Choose an available category." },
        },
        { status: 400 },
      );
    }

    const year = new Date().getFullYear();
    await client.query("SELECT pg_advisory_xact_lock($1, $2)", [824207, year]);

    const buildingResult = await client.query<{ id: number }>(
      `INSERT INTO buildings (name)
       VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [building],
    );

    const sequenceResult = await client.query<{ nextNumber: number }>(
      `SELECT COALESCE(
         MAX(SUBSTRING(ticket_no FROM '([0-9]+)$')::INTEGER),
         0
       ) + 1 AS "nextNumber"
       FROM complaints
       WHERE ticket_no LIKE $1`,
      [`CMP-${year}-%`],
    );
    const ticketNo = `CMP-${year}-${String(sequenceResult.rows[0].nextNumber).padStart(4, "0")}`;
    const complaintId = randomUUID();
    const title = description.split(/\r?\n/)[0].slice(0, 120);

    await client.query(
      `INSERT INTO complaints (
         id, ticket_no, reporter_id, category_id, building_id, room_label,
        title, description, photo_url, status, created_at, updated_at
       )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'submitted', NOW(), NOW())`,
      [
        complaintId,
        ticketNo,
        authorization.session.userId,
        category.rows[0].id,
        buildingResult.rows[0].id,
        room,
        title,
        description,
        verifiedPhotos[0]?.pathname ?? photoUrl,
      ],
    );

    for (const photo of verifiedPhotos) {
      await client.query(
        `INSERT INTO complaint_attachments (
           id, complaint_id, file_name, file_url, mime_type,
           file_size_bytes, uploaded_by_id, uploaded_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
        [
          randomUUID(),
          complaintId,
          photo.fileName,
          photo.pathname,
          photo.mimeType,
          photo.fileSizeBytes,
          authorization.session.userId,
        ],
      );
    }

    await client.query(
      `INSERT INTO status_history (
         id, complaint_id, event_type, from_status, to_status, actor_id, created_at
       )
       VALUES ($1, $2, 'submitted', NULL, 'submitted', $3, NOW())`,
      [randomUUID(), complaintId, authorization.session.userId],
    );

    await client.query("COMMIT");
    transactionStarted = false;
    return NextResponse.json(
      { complaint: { ticketNo, status: "Submitted" } },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Could not roll back complaint submission.", rollbackError);
      }
    }
    console.error("Could not submit facility complaint.", error);
    return NextResponse.json(
      { error: "Unable to submit your complaint right now. Please try again." },
      { status: 500 },
    );
  } finally {
    client?.release();
  }
}
