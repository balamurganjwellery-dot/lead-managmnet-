import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const env = fs.readFileSync(envPath, "utf8");
  for (const line of env.split(/\r?\n/)) {
    const idx = line.indexOf("=");
    if (idx > 0 && !line.startsWith("#")) {
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.NETLIFY_DB_URL;

if (!connectionString) {
  console.error("Missing DATABASE_URL / POSTGRES_URL");
  process.exit(1);
}

const migrationsRoot = path.join(process.cwd(), "netlify/database/migrations");
const dirs = fs
  .readdirSync(migrationsRoot, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

const latest = dirs[dirs.length - 1];
const sqlFile = path.join(migrationsRoot, latest, "migration.sql");
const statements = fs
  .readFileSync(sqlFile, "utf8")
  .split("--> statement-breakpoint")
  .map((s) => s.trim())
  .filter(Boolean);

const pool = new Pool({
  connectionString,
  ssl: connectionString.includes("localhost")
    ? false
    : { rejectUnauthorized: false },
});

try {
  for (const stmt of statements) {
    try {
      await pool.query(stmt);
    } catch (err) {
      if (
        err &&
        typeof err === "object" &&
        "code" in err &&
        (err.code === "42P07" || err.code === "42701" || err.code === "42710")
      ) {
        // Table/column/constraint already exists
        continue;
      }
      throw err;
    }
  }
  console.log(`Applied migration ${latest} (${statements.length} statements).`);
} finally {
  await pool.end();
}
