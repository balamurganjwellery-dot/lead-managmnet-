import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { AppDb } from "@/lib/db";
import { sessions, trustedDevices, users } from "@/lib/db/schema";
import { AuthUser } from "@/types";

export const SESSION_COOKIE_NAME = "zns_session";
export const DEVICE_COOKIE_NAME = "zns_device";
const DEFAULT_SESSION_TTL_DAYS = 7;
const TRUSTED_DEVICE_TTL_DAYS = 180;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashSessionToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return toHex(new Uint8Array(digest));
}

export async function createSession(
  db: AppDb,
  userId: string,
  ttlDays = DEFAULT_SESSION_TTL_DAYS
): Promise<{ token: string; expiresAt: Date }> {
  const rawBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = toHex(rawBytes);
  const tokenHash = await hashSessionToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    id: crypto.randomUUID(),
    userId,
    tokenHash,
    expiresAt: expiresAt.toISOString(),
    createdAt: now.toISOString(),
  });

  return { token, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function registerTrustedDevice(
  db: AppDb,
  userId: string,
  deviceLabel: string
) {
  const rawBytes = crypto.getRandomValues(new Uint8Array(32));
  const deviceToken = toHex(rawBytes);
  const deviceTokenHash = await hashSessionToken(deviceToken);
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + TRUSTED_DEVICE_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  await db.insert(trustedDevices).values({
    id: crypto.randomUUID(),
    userId,
    deviceTokenHash,
    deviceLabel: deviceLabel.slice(0, 120),
    lastSeenAt: now.toISOString(),
    createdAt: now.toISOString(),
  });

  const cookieStore = await cookies();
  cookieStore.set(DEVICE_COOKIE_NAME, deviceToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function hasTrustedDeviceForUser(
  db: AppDb,
  userId: string
): Promise<boolean> {
  const cookieStore = await cookies();
  const deviceToken = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
  if (!deviceToken) return false;

  const hash = await hashSessionToken(deviceToken);
  const rows = await db
    .select()
    .from(trustedDevices)
    .where(eq(trustedDevices.deviceTokenHash, hash))
    .limit(1);

  if (rows.length === 0 || rows[0].userId !== userId) return false;

  await db
    .update(trustedDevices)
    .set({ lastSeenAt: new Date().toISOString() })
    .where(eq(trustedDevices.id, rows[0].id));

  return true;
}

export async function getSessionUser(db: AppDb): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const tokenHash = await hashSessionToken(token);
  const rows = await db
    .select({
      sessionId: sessions.id,
      expiresAt: sessions.expiresAt,
      userId: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      operatorCode: users.operatorCode,
      role: users.role,
      isActive: users.isActive,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1);

  if (rows.length === 0) return null;

  const row = rows[0];
  const nowIso = new Date().toISOString();
  if (row.expiresAt <= nowIso || !row.isActive) {
    await db.delete(sessions).where(eq(sessions.id, row.sessionId));
    return null;
  }

  return {
    id: row.userId,
    name: row.name,
    email: row.email,
    phone: row.phone,
    operatorCode: row.operatorCode,
    role: row.role,
    isActive: row.isActive,
  };
}

export async function invalidateCurrentSession(db: AppDb) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    const tokenHash = await hashSessionToken(token);
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }
  await clearSessionCookie();
}
