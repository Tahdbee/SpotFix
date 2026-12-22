import { neon } from "@neondatabase/serverless";
import { connection } from "next/server";

export async function GET() {
  await connection();
  try {
    const sql = neon(process.env.DATABASE_URL!);
    await sql`SELECT 1`;
    return Response.json({ status: "ok", db: "connected" }, { status: 200 });
  } catch (error) {
    console.error("Health check DB error:", error);
    return Response.json({ status: "error", db: "disconnected" }, { status: 503 });
  }
}