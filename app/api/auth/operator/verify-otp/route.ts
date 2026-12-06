import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { otpVerifications, users } from "@/lib/db/schema";
import { hashOtpCode } from "@/lib/auth/otp";
import {
  createSession,
  registerTrustedDevice,
  setSessionCookie,
} from "@/lib/auth/session";
import { clearFailedAttempts } from "@/lib/auth/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      operatorCode?: string;
      otp?: string;
      trustDevice?: boolean;
      deviceLabel?: string;
    } | null;

    const code = (body?.operatorCode || "").trim().toUpperCase();
    const otp = (body?.otp || "").trim();

    if (!code || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Enter a valid 6-digit OTP." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const found = await db
      .select()
      .from(users)
      .where(and(eq(users.operatorCode, code), eq(users.role, "OPERATOR")))
      .limit(1);

    if (found.length === 0 || !found[0].isActive) {
      return NextResponse.json(
        { error: "Invalid or inactive operator account." },
        { status: 401 }
      );
    }

    const user = found[0];
    const otpRows = await db
      .select()
      .from(otpVerifications)
      .where(
        and(
          eq(otpVerifications.userId, user.id),
          eq(otpVerifications.purpose, "LOGIN"),
          isNull(otpVerifications.verifiedAt)
        )
      )
      .orderBy(desc(otpVerifications.createdAt))
      .limit(1);

    if (otpRows.length === 0) {
      return NextResponse.json(
        { error: "No active OTP found. Please request a new OTP." },
        { status: 400 }
      );
    }

    const record = otpRows[0];
    const nowIso = new Date().toISOString();

    if (record.expiresAt <= nowIso) {
      return NextResponse.json(
        { error: "OTP has expired. Please request a new one." },
        { status: 401 }
      );
    }

    if (record.attempts >= 5) {
      return NextResponse.json(
        { error: "Too many wrong OTP attempts. Request a new OTP." },
        { status: 429 }
      );
    }

    const expectedHash = await hashOtpCode(user.id, otp);
    if (record.otpHash !== expectedHash) {
      await db
        .update(otpVerifications)
        .set({ attempts: record.attempts + 1 })
        .where(eq(otpVerifications.id, record.id));

      return NextResponse.json(
        { error: "Incorrect OTP. Please try again." },
        { status: 401 }
      );
    }

    await db
      .update(otpVerifications)
      .set({ verifiedAt: nowIso })
      .where(eq(otpVerifications.id, record.id));

    await clearFailedAttempts(db, `otp_req:${code}`);

    const trustDevice = Boolean(body?.trustDevice);
    const { token, expiresAt } = await createSession(
      db,
      user.id,
      trustDevice ? 30 : 7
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
      trustedDevice: trustDevice,
    });
  } catch (err) {
    console.error("[POST /api/auth/operator/verify-otp]", err);
    return NextResponse.json(
      { error: "Unable to verify OTP." },
      { status: 500 }
    );
  }
}
