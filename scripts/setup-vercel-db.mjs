/**
 * Apply Drizzle Postgres migrations and seed 2 Founder accounts.
 * Reads DATABASE_URL from process.env or .env.local.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import pg from "pg";

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.join(process.cwd(), ".env.local");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf8");
    const match = content.match(/^DATABASE_URL=["']?([^"'\r\n]+)["']?/m);
    if (match) return match[1];
  }
  throw new Error("DATABASE_URL not found in env or .env.local");
}

function hashPassword(password) {
  const iterations = 100_000;
  const salt = crypto.randomBytes(16);
  const derived = crypto.pbkdf2Sync(password, salt, iterations, 32, "sha256");
  return `pbkdf2_sha256$${iterations}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

const dbUrl = loadDatabaseUrl();
const pool = new pg.Pool({
  connectionString: dbUrl,
  ssl: { rejectUnauthorized: false },
});

const migrationsDir = path.join(process.cwd(), "netlify", "database", "migrations");
const entries = fs
  .readdirSync(migrationsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

console.log("Applying migrations:", entries);
for (const dir of entries) {
  const sqlFile = path.join(migrationsDir, dir, "migration.sql");
  if (!fs.existsSync(sqlFile)) continue;
  const sql = fs.readFileSync(sqlFile, "utf8");
  const statements = sql
    .split("--> statement-breakpoint")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const stmt of statements) {
    try {
      await pool.query(stmt);
    } catch (err) {
      // Ignore already exists errors so script is idempotent
      if (!["42P07", "42710"].includes(err?.code)) {
        throw err;
      }
    }
  }
}
console.log("Migrations applied.");

const f1Pass = process.env.SEED_FOUNDER_1_PASSWORD || "ZnsFounder1@2026";
const f2Pass = process.env.SEED_FOUNDER_2_PASSWORD || "ZnsFounder2@2026";
const now = new Date().toISOString();

const founders = [
  {
    id: crypto.randomUUID(),
    name: "Arjun Mehta",
    email: "arjun@zennovasolutions.com",
    phone: "+91 98450 11223",
    passwordHash: hashPassword(f1Pass),
  },
  {
    id: crypto.randomUUID(),
    name: "Priya Nair",
    email: "priya@zennovasolutions.com",
    phone: "+91 98450 22334",
    passwordHash: hashPassword(f2Pass),
  },
];

for (const f of founders) {
  await pool.query(
    `INSERT INTO users (id, name, email, phone, password_hash, role, is_active, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, 'FOUNDER', true, $6, $7)
     ON CONFLICT (email) DO NOTHING`,
    [f.id, f.name, f.email, f.phone, f.passwordHash, now, now]
  );
}

console.log("Seeded 2 Founder accounts into Neon Postgres.");
await pool.end();
