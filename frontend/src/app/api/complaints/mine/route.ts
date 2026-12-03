import { NextRequest, NextResponse } from "next/server";
import type { QueryResultRow } from "pg";
import { authorizeApiRequest, getDatabasePool } from "@/lib/auth";

type ReporterComplaintRow = QueryResultRow & {
  id: string;
  ticketNo: string;
  title: string;
  status: string;
  priority: string | null;
  createdAt: Date;
  photoUrl: string | null;
  category: string;
  building: string;
  room: string | null;
};

export async function GET(request: NextRequest) {
  const authorization = await authorizeApiRequest(request, ["reporter"]);
  if (authorization.response) {
    return authorization.response;
  }

  try {
    const result = await getDatabasePool().query<ReporterComplaintRow>(
      `SELECT
         c.id,
         c.ticket_no AS "ticketNo",
         c.title,
         c.status,
         c.priority,
         c.created_at AS "createdAt",
         c.photo_url AS "photoUrl",
         categories.name AS category,
         buildings.name AS building,
         COALESCE(rooms.name, c.room_label) AS room
       FROM complaints AS c
       JOIN categories ON categories.id = c.category_id
       JOIN buildings ON buildings.id = c.building_id
       LEFT JOIN rooms ON rooms.id = c.room_id
       WHERE c.reporter_id = $1
       ORDER BY c.created_at DESC`,
      [authorization.session.userId],
    );

    return NextResponse.json(
      { complaints: result.rows },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not load reporter complaints.", error);
    return NextResponse.json(
      { error: "Unable to load your reports right now. Please try again." },
      { status: 500 },
    );
  }
}
