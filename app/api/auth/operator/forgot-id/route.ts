import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { otpVerifications, users } from "@/lib/db/schema";
import { normalizePhone } from "@/lib/excel/parse-leads";
import { generateOtpCode, hashOtpCode, sendSmsOtp } from "@/lib/auth/otp";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      action?: "request" | "verify";
      phone?: string;
      name?: string;
      otp?: string;
    } | null;

    const action = body?.action || "request";
    const phone = normalizePhone(body?.phone || "");
    const db = await getDb();

    if (phone.length < 7) {
      return NextResponse.json(
        { error: "Enter your registered mobile number." },
        { status: 400 }
      );
    }

    const operators = await db
      .select()
      .from(users)
      .where(and(eq(users.role, "OPERATOR"), eq(users.isActive, true)));

    const matched = operators.find(
      (op) => normalizePhone(op.phone || "") === phone
    );

    if (!matched) {
      return NextResponse.json(
        { error: "No active Operator found with this mobile number." },
        { status: 404 }
      );
    }

    if (action === "request") {
      const providedName = (body?.name || "").trim().toLowerCase();
      if (
        !providedName ||
        !matched.name.toLowerCase().includes(providedName)
      ) {
        return NextResponse.json(
          { error: "Name did not match our records for this mobile number." },
          { status: 401 }
        );
      }

      const otp = generateOtpCode();
      const otpHash = await hashOtpCode(matched.id, otp);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 5 * 60 * 1000).toISOString();

      await db.insert(otpVerifications).values({
        id: crypto.randomUUID(),
        userId: matched.id,
        purpose: "FORGOT_ID",
        otpHash,
        attempts: 0,
        expiresAt,
        verifiedAt: null,
        createdAt: now.toISOString(),
      });

      const sms = await sendSmsOtp(
        matched.phone || phone,
        otp,
        matched.name
      );
      if (!sms.sent) {
        return NextResponse.json(
          { error: sms.error || "Unable to send OTP." },
          { status: 503 }
        );
      }

      return NextResponse.json({ ok: true });
    }

    // Verify OTP and reveal Operator ID
    const otp = (body?.otp || "").trim();
    if (!/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Enter a valid 6-digit OTP." },
        { status: 400 }
      );
    }

    const otpRows = await db
      .select()
      .from(otpVerifications)
      .where(
        and(
          eq(otpVerifications.userId, matched.id),
          eq(otpVerifications.purpose, "FORGOT_ID"),
          isNull(otpVerifications.verifiedAt)
        )
      )
      .orderBy(desc(otpVerifications.createdAt))
      .limit(1);

    if (otpRows.length === 0) {
      return NextResponse.json(
        { error: "No active OTP found. Request a new one." },
        { status: 400 }
      );
    }

    const record = otpRows[0];
    const nowIso = new Date().toISOString();
    if (record.expiresAt <= nowIso) {
      return NextResponse.json(
        { error: "OTP expired. Request a new one." },
        { status: 401 }
      );
    }

    const expectedHash = await hashOtpCode(matched.id, otp);
    if (record.otpHash !== expectedHash) {
      await db
        .update(otpVerifications)
        .set({ attempts: record.attempts + 1 })
        .where(eq(otpVerifications.id, record.id));
      return NextResponse.json({ error: "Incorrect OTP." }, { status: 401 });
    }

    await db
      .update(otpVerifications)
      .set({ verifiedAt: nowIso })
      .where(eq(otpVerifications.id, record.id));

    return NextResponse.json({
      ok: true,
      name: matched.name,
      operatorCode: matched.operatorCode || "Not assigned yet",
    });
  } catch (err) {
    console.error("[POST /api/auth/operator/forgot-id]", err);
    return NextResponse.json(
      { error: "Unable to recover Operator ID." },
      { status: 500 }
    );
  }
}
