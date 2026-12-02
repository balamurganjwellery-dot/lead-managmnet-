/**
 * Secure Founder Seed Script for Cloudflare D1
 *
 * Usage:
 *   SEED_FOUNDER_1_PASSWORD="..." SEED_FOUNDER_2_PASSWORD="..." node scripts/seed-founders.mjs [--remote]
 *
 * Never hardcode production passwords in source code.
 */
import crypto from "node:crypto";
import { execSync } from "node:child_process";

const ITERATIONS = 100_000;
const KEY_LENGTH = 32;

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.pbkdf2Sync(password, salt, ITERATIONS, KEY_LENGTH, "sha256");
  return `pbkdf2_sha256$${ITERATIONS}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

const f1Email = (process.env.SEED_FOUNDER_1_EMAIL || "arjun@zennovasolutions.com").toLowerCase();
const f1Pass = process.env.SEED_FOUNDER_1_PASSWORD;
const f2Email = (process.env.SEED_FOUNDER_2_EMAIL || "priya@zennovasolutions.com").toLowerCase();
const f2Pass = process.env.SEED_FOUNDER_2_PASSWORD;

if (!f1Pass || !f2Pass) {
  console.error("ERROR: Set SEED_FOUNDER_1_PASSWORD and SEED_FOUNDER_2_PASSWORD environment variables.");
  process.exit(1);
}

const now = new Date().toISOString();
const founders = [
  {
    id: crypto.randomUUID(),
    name: "Arjun Mehta",
    email: f1Email,
    phone: "+91 98450 11223",
    passwordHash: hashPassword(f1Pass),
  },
  {
    id: crypto.randomUUID(),
    name: "Priya Nair",
    email: f2Email,
    phone: "+91 98450 22334",
    passwordHash: hashPassword(f2Pass),
  },
];

const sql = founders
  .map(
    (f) =>
      `INSERT INTO users (id, name, email, phone, password_hash, role, is_active, created_at, updated_at) VALUES ('${f.id}', '${f.name}', '${f.email}', '${f.phone}', '${f.passwordHash}', 'FOUNDER', 1, '${now}', '${now}') ON CONFLICT(email) DO NOTHING;`
  )
  .join("\n");

const isRemote = process.argv.includes("--remote");
const targetFlag = isRemote ? "--remote" : "--local";
const escapedSql = sql.replace(/"/g, '\\"').replace(/\n/g, " ");

console.log(`Seeding 2 Founder accounts to D1 (${targetFlag})...`);
execSync(
  `npx wrangler d1 execute zns-lead-tracker-db ${targetFlag} --command "${escapedSql}"`,
  { stdio: "inherit" }
);
console.log("Founder accounts seeded successfully.");
