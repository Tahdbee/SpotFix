import { connection } from "next/server";
import { getDatabasePool } from "@/lib/auth";

export async function GET() {
  await connection();
  try {
    await getDatabasePool().query("SELECT 1");
    return Response.json({ status: "ok", db: "connected" }, { status: 200 });
  } catch (error) {
    console.error("Health check DB error:", error, {
      hasPooledDatabaseUrl: Boolean(process.env.DATABASE_URL_POOLED),
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
    });
    return Response.json({ status: "error", db: "disconnected" }, { status: 503 });
  }
}
