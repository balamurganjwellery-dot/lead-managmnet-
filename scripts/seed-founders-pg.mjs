/**
 * Seed 2 Founder accounts into Netlify DB (Postgres).
 *
 * Usage:
 *   $env:NETLIFY_DB_URL="postgresql://..."
 *   $env:SEED_FOUNDER_1_PASSWORD="StrongPassword1!"
 *   $env:SEED_FOUNDER_2_PASSWORD="StrongPassword2!"
 *   node scripts/seed-founders-pg.mjs
 */
import crypto from "node:crypto";
import { getDatabase } from "@netlify/database";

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
  console.error("ERROR: Set SEED_FOUNDER_1_PASSWORD and SEED_FOUNDER_2_PASSWORD.");
  process.exit(1);
}

const db = getDatabase();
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

for (const f of founders) {
  await db.sql`
    INSERT INTO users (id, name, email, phone, password_hash, role, is_active, created_at, updated_at)
    VALUES (${f.id}, ${f.name}, ${f.email}, ${f.phone}, ${f.passwordHash}, 'FOUNDER', true, ${now}, ${now})
    ON CONFLICT (email) DO NOTHING
  `;
}

console.log("Seeded 2 Founder accounts into Netlify DB (Postgres).");
