import { eq } from "drizzle-orm";
import { AppDb } from "@/lib/db";
import { loginAttempts } from "@/lib/db/schema";

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

export async function checkRateLimit(
  db: AppDb,
  key: string
): Promise<{ allowed: boolean; retryAfterMinutes?: number }> {
  const rows = await db
    .select()
    .from(loginAttempts)
    .where(eq(loginAttempts.key, key))
    .limit(1);

  if (rows.length === 0) return { allowed: true };
  const record = rows[0];
  if (record.lockedUntil) {
    const now = Date.now();
    const lockedMs = new Date(record.lockedUntil).getTime();
    if (lockedMs > now) {
      return {
        allowed: false,
        retryAfterMinutes: Math.ceil((lockedMs - now) / 60000),
      };
    }
  }
  return { allowed: true };
}

export async function recordFailedAttempt(db: AppDb, key: string) {
  const nowIso = new Date().toISOString();
  const rows = await db
    .select()
    .from(loginAttempts)
    .where(eq(loginAttempts.key, key))
    .limit(1);

  if (rows.length === 0) {
    await db.insert(loginAttempts).values({
      id: crypto.randomUUID(),
      key,
      attempts: 1,
      lockedUntil: null,
      updatedAt: nowIso,
    });
    return;
  }

  const nextAttempts = rows[0].attempts + 1;
  const lockedUntil =
    nextAttempts >= MAX_ATTEMPTS
      ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000).toISOString()
      : null;

  await db
    .update(loginAttempts)
    .set({
      attempts: nextAttempts,
      lockedUntil,
      updatedAt: nowIso,
    })
    .where(eq(loginAttempts.id, rows[0].id));
}

export async function clearFailedAttempts(db: AppDb, key: string) {
  await db.delete(loginAttempts).where(eq(loginAttempts.key, key));
}
