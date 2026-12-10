import { randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import pg from "pg";

const { Pool } = pg;

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} must be configured before seeding accounts.`);
  }
  return value;
}

function validateAccount(account, label, withSpecialty = false) {
  if (!account || typeof account !== "object" || Array.isArray(account)) {
    throw new Error(`${label} must be a JSON object.`);
  }

  const fullName =
    typeof account.fullName === "string" ? account.fullName.trim() : "";
  const email =
    typeof account.email === "string" ? account.email.trim().toLowerCase() : "";
  const password =
    typeof account.password === "string" ? account.password : "";
  const specialty =
    typeof account.specialty === "string" ? account.specialty.trim() : "";
  if (
    !fullName ||
    fullName.length > 120 ||
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof password !== "string" ||
    Buffer.byteLength(password, "utf8") < 12 ||
    Buffer.byteLength(password, "utf8") > 72 ||
    (withSpecialty && (!specialty || specialty.length > 120))
  ) {
    throw new Error(
      `${label} needs a full name, valid email, password (12-72 bytes),${
        withSpecialty ? " and specialty." : "."
      }`,
    );
  }

  return { fullName, email, password, specialty };
}

function parseJsonEnv(name) {
  try {
    return JSON.parse(requiredEnv(name));
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`${name} must contain valid JSON.`);
    }
    throw error;
  }
}

async function seedUser(client, account, role) {
  const passwordHash = await hash(account.password, 12);
  const existingResult = await client.query(
    `SELECT id, role
     FROM users
     WHERE lower(email) = $1
     FOR UPDATE`,
    [account.email],
  );
  const existing = existingResult.rows[0];
  if (existing && existing.role !== role) {
    throw new Error(
      `Refusing to change ${account.email} from role ${existing.role} to ${role}.`,
    );
  }

  if (existing) {
    await client.query(
      `UPDATE users
       SET full_name = $2, password_hash = $3, is_active = TRUE
       WHERE id = $1`,
      [existing.id, account.fullName, passwordHash],
    );
    return existing.id;
  }

  const id = randomUUID();
  await client.query(
    `INSERT INTO users (id, full_name, email, password_hash, role, is_active)
     VALUES ($1, $2, $3, $4, $5, TRUE)`,
    [id, account.fullName, account.email, passwordHash, role],
  );
  return id;
}

const unitHead = validateAccount(
  parseJsonEnv("SPOTFIX_UNIT_HEAD_JSON"),
  "Unit Head account",
);
const technicianInput = parseJsonEnv("SPOTFIX_TECHNICIANS_JSON");
if (!Array.isArray(technicianInput) || technicianInput.length === 0) {
  throw new Error("SPOTFIX_TECHNICIANS_JSON must be a non-empty JSON array.");
}
const technicians = technicianInput.map((account, index) =>
  validateAccount(account, `Technician ${index + 1}`, true),
);
const emailSet = new Set([
  unitHead.email,
  ...technicians.map((item) => item.email),
]);
if (emailSet.size !== technicians.length + 1) {
  throw new Error("Each seeded account must have a unique email.");
}

const databaseUrl = requiredEnv("DATABASE_URL");
const pool = new Pool({ connectionString: databaseUrl });
let client;
let transactionStarted = false;

try {
  client = await pool.connect();
  await client.query("BEGIN");
  transactionStarted = true;
  await seedUser(client, unitHead, "unit_head");

  for (const technician of technicians) {
    const userId = await seedUser(client, technician, "technician");
    await client.query(
      `INSERT INTO technician_profiles (user_id, specialty)
       VALUES ($1, $2)
       ON CONFLICT (user_id)
       DO UPDATE SET specialty = EXCLUDED.specialty`,
      [userId, technician.specialty],
    );
  }

  await client.query("COMMIT");
  transactionStarted = false;
  console.log(
    `Seeded 1 Unit Head and ${technicians.length} technician account(s).`,
  );
} catch (error) {
  if (client && transactionStarted) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Could not roll back account seeding:", rollbackError.message);
    }
  }
  console.error("Could not seed starter accounts:", error.message);
  process.exitCode = 1;
} finally {
  client?.release();
  await pool.end();
}
