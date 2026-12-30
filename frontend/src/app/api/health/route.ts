import { connection } from "next/server";
import { getDatabasePool } from "@/lib/auth";

export async function GET() {
  await connection();
  try {
    const result = await getDatabasePool().query<{
      count: string;
      db: string;
    }>("SELECT COUNT(*)::text AS count, current_database() AS db FROM users");
    const raw = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || "";
    let host = "unknown";
    try {
      host = new URL(raw).hostname;
    } catch {
      // ignore invalid URL
    }
    return Response.json(
      {
        status: "ok",
        db: "connected",
        database: result.rows[0]?.db,
        host,
        users: Number(result.rows[0]?.count ?? 0),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Health check DB error:", error, {
      hasPooledDatabaseUrl: Boolean(process.env.DATABASE_URL_POOLED),
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
    });
    return Response.json({ status: "error", db: "disconnected" }, { status: 503 });
  }
}
