import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { otpVerifications, users } from "@/lib/db/schema";
import { normalizePhone } from "@/lib/excel/parse-leads";
import { generateOtpCode, hashOtpCode, sendSmsOtp } from "@/lib/auth/otp";
import { checkRateLimit, recordFailedAttempt } from "@/lib/auth/rate-limit";
import { hasTrustedDeviceForUser } from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      operatorCode?: string;
      phone?: string;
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
    const rateKey = `otp_req:${code}`;
    const limit = await checkRateLimit(db, rateKey);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Too many OTP requests. Try again in ${limit.retryAfterMinutes} minute(s).`,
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
    const otp = generateOtpCode();
    const otpHash = await hashOtpCode(user.id, otp);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000).toISOString();

    await db.insert(otpVerifications).values({
      id: crypto.randomUUID(),
      userId: user.id,
      purpose: "LOGIN",
      otpHash,
      attempts: 0,
      expiresAt,
      verifiedAt: null,
      createdAt: now.toISOString(),
    });

    const sms = await sendSmsOtp(user.phone || phone, otp, user.name);
    if (!sms.sent) {
      return NextResponse.json(
        { error: sms.error || "Unable to send OTP." },
        { status: 503 }
      );
    }

    const isTrustedDevice = await hasTrustedDeviceForUser(db, user.id);
    const maskedPhone = `••••${phone.slice(-4)}`;

    return NextResponse.json({
      ok: true,
      maskedPhone,
      isTrustedDevice,
      operatorName: user.name,
    });
  } catch (err) {
    console.error("[POST /api/auth/operator/request-otp]", err);
    return NextResponse.json(
      { error: "Unable to process OTP request." },
      { status: 500 }
    );
  }
}
