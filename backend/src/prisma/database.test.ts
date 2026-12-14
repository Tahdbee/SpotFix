import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { Pool } from "pg";

const connectionString = process.env["DATABASE_URL"];

if (!connectionString) {
  throw new Error("DATABASE_URL is required to run database tests.");
}

const pool = new Pool({ connectionString });

afterAll(async () => {
  await pool.end();
});

describe("baseline database schema", () => {
  it("has the users and complaints tables", async () => {
    const result = await pool.query(`
      SELECT
        to_regclass('public.users') AS users,
        to_regclass('public.complaints') AS complaints
    `);

    expect(result.rows[0]?.users).toBe("users");
    expect(result.rows[0]?.complaints).toBe("complaints");
  });
});