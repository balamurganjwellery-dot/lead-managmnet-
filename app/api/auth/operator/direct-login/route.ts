import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { normalizePhone } from "@/lib/excel/parse-leads";
import {
  checkRateLimit,
  clearFailedAttempts,
  recordFailedAttempt,
} from "@/lib/auth/rate-limit";
import {
  createSession,
  hasTrustedDeviceForUser,
  registerTrustedDevice,
  setSessionCookie,
} from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      operatorCode?: string;
      phone?: string;
      trustDevice?: boolean;
      deviceLabel?: string;
    } | null;

    const code = (body?.operatorCode || "").trim().toUpperCase();
    const phone = normalizePhone(body?.phone || "");

    if (!code || phone.length < 7) {
      return NextResponse.json(
        { error: "Enter both your Operator ID and registered mobile number." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const rateKey = `op_login:${code}`;
    const limit = await checkRateLimit(db, rateKey);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Too many sign-in attempts. Try again in ${limit.retryAfterMinutes} minute(s).`,
        },
        { status: 429 }
      );
    }

    const found = await db
      .select()
      .from(users)
      .where(and(eq(users.operatorCode, code), eq(users.role, "OPERATOR")))
      .limit(1);

    if (
      found.length === 0 ||
      !found[0].isActive ||
      normalizePhone(found[0].phone || "") !== phone
    ) {
      await recordFailedAttempt(db, rateKey);
      return NextResponse.json(
        { error: "Operator ID or registered mobile number did not match." },
        { status: 401 }
      );
    }

    const user = found[0];
    await clearFailedAttempts(db, rateKey);

    const trustDevice = Boolean(body?.trustDevice);
    const alreadyTrusted = await hasTrustedDeviceForUser(db, user.id);

    const { token, expiresAt } = await createSession(
      db,
      user.id,
      trustDevice || alreadyTrusted ? 30 : 7
    );
    await setSessionCookie(token, expiresAt);

    if (trustDevice) {
      await registerTrustedDevice(
        db,
        user.id,
        body?.deviceLabel || "Mobile Browser"
      );
    }

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        operatorCode: user.operatorCode,
        role: user.role,
        isActive: user.isActive,
      },
      trustedDevice: trustDevice || alreadyTrusted,
    });
  } catch (err) {
    console.error("[POST /api/auth/operator/direct-login]", err);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
