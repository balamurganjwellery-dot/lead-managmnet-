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

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      phone?: string;
      name?: string;
    } | null;

    const phone = normalizePhone(body?.phone || "");
    const providedName = (body?.name || "").trim().toLowerCase();

    if (!providedName || phone.length < 7) {
      return NextResponse.json(
        { error: "Enter both your full name and registered mobile number." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const rateKey = `forgot_id:${phone}`;
    const limit = await checkRateLimit(db, rateKey);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Too many lookup attempts. Try again in ${limit.retryAfterMinutes} minute(s).`,
        },
        { status: 429 }
      );
    }

    const operators = await db
      .select()
      .from(users)
      .where(and(eq(users.role, "OPERATOR"), eq(users.isActive, true)));

    const matched = operators.find(
      (op) => normalizePhone(op.phone || "") === phone
    );

    if (!matched || !matched.name.toLowerCase().includes(providedName)) {
      await recordFailedAttempt(db, rateKey);
      return NextResponse.json(
        { error: "Name or mobile number did not match our records." },
        { status: 401 }
      );
    }

    await clearFailedAttempts(db, rateKey);

    return NextResponse.json({
      ok: true,
      name: matched.name,
      operatorCode: matched.operatorCode || "Not assigned yet",
    });
  } catch (err) {
    console.error("[POST /api/auth/operator/forgot-id]", err);
    return NextResponse.json(
      { error: "Unable to recover Operator ID right now." },
      { status: 500 }
    );
  }
}
