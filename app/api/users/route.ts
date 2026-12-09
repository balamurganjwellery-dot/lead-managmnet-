import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import {
  callHistory,
  leadAssignments,
  leadStatusHistory,
  onlinePresenceReviews,
  socialReviews,
  users,
} from "@/lib/db/schema";
import { apiErrorResponse, requireFounder } from "@/lib/auth/guards";
import { hashPassword } from "@/lib/auth/password";
import {
  createOperatorSchema,
  toggleUserStatusSchema,
} from "@/lib/validation/schemas";

const MAX_ACTIVE_OPERATORS = 5;

export async function GET() {
  try {
    const { db } = await requireFounder();
    const list = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        operatorCode: users.operatorCode,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users);

    // Backfill operatorCode for any existing operators created before Phase 3
    let nextNum = 1;
    const usedCodes = new Set(
      list.map((u) => u.operatorCode).filter((c): c is string => Boolean(c))
    );
    for (const u of list) {
      if (u.role === "OPERATOR" && !u.operatorCode) {
        while (usedCodes.has(`ZNS-OP-${String(nextNum).padStart(2, "0")}`)) {
          nextNum += 1;
        }
        const code = `ZNS-OP-${String(nextNum).padStart(2, "0")}`;
        usedCodes.add(code);
        u.operatorCode = code;
        await db
          .update(users)
          .set({ operatorCode: code })
          .where(eq(users.id, u.id));
      }
    }

    return NextResponse.json({ users: list });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { db } = await requireFounder();
    const body = await req.json().catch(() => null);
    const parsed = createOperatorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const activeOperators = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.role, "OPERATOR"), eq(users.isActive, true)));

    if (activeOperators.length >= MAX_ACTIVE_OPERATORS) {
      return NextResponse.json(
        {
          error: `Initial capacity reached: maximum ${MAX_ACTIVE_OPERATORS} active operators allowed.`,
        },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const allOps = await db
      .select({ operatorCode: users.operatorCode })
      .from(users)
      .where(eq(users.role, "OPERATOR"));

    const usedCodes = new Set(
      allOps.map((o) => o.operatorCode).filter((c): c is string => Boolean(c))
    );
    let num = 1;
    while (usedCodes.has(`ZNS-OP-${String(num).padStart(2, "0")}`)) {
      num += 1;
    }
    const operatorCode = `ZNS-OP-${String(num).padStart(2, "0")}`;

    const now = new Date().toISOString();
    const passwordHash = await hashPassword(parsed.data.password);
    const id = crypto.randomUUID();

    // Never allow creating FOUNDER accounts via API
    await db.insert(users).values({
      id,
      name: parsed.data.name,
      email,
      phone: parsed.data.phone ?? null,
      operatorCode,
      passwordHash,
      role: "OPERATOR",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json(
      {
        user: {
          id,
          name: parsed.data.name,
          email,
          phone: parsed.data.phone ?? null,
          operatorCode,
          role: "OPERATOR",
          isActive: true,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { db } = await requireFounder();
    const body = await req.json().catch(() => null);
    const parsed = toggleUserStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const target = await db
      .select()
      .from(users)
      .where(eq(users.id, parsed.data.userId))
      .limit(1);

    if (target.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (target[0].role === "FOUNDER") {
      return NextResponse.json(
        { error: "Founder accounts cannot be deactivated here." },
        { status: 400 }
      );
    }

    if (parsed.data.isActive) {
      const activeOperators = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, "OPERATOR"), eq(users.isActive, true)));

      if (
        !target[0].isActive &&
        activeOperators.length >= MAX_ACTIVE_OPERATORS
      ) {
        return NextResponse.json(
          {
            error: `Maximum ${MAX_ACTIVE_OPERATORS} active operators allowed.`,
          },
          { status: 400 }
        );
      }
    }

    await db
      .update(users)
      .set({
        isActive: parsed.data.isActive,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(users.id, parsed.data.userId));

    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { db, user: founder } = await requireFounder();
    const userIdParam = req.nextUrl.searchParams.get("userId");
    const body = (await req.json().catch(() => null)) as {
      userId?: string;
      all?: boolean;
    } | null;

    const targetId = userIdParam || body?.userId;
    const removeAll =
      req.nextUrl.searchParams.get("all") === "true" || Boolean(body?.all);

    let targetIds: string[] = [];

    if (removeAll) {
      const allOps = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.role, "OPERATOR"));
      targetIds = allOps.map((o) => o.id);
    } else if (targetId) {
      const target = await db
        .select({ id: users.id, role: users.role })
        .from(users)
        .where(eq(users.id, targetId))
        .limit(1);

      if (target.length === 0) {
        return NextResponse.json({ error: "Operator not found" }, { status: 404 });
      }
      if (target[0].role === "FOUNDER") {
        return NextResponse.json(
          { error: "Founder accounts cannot be removed." },
          { status: 400 }
        );
      }
      targetIds = [target[0].id];
    } else {
      return NextResponse.json(
        { error: "Provide userId or all=true." },
        { status: 400 }
      );
    }

    if (targetIds.length === 0) {
      return NextResponse.json({ ok: true, removedCount: 0 });
    }

    await db.transaction(async (tx) => {
      await tx
        .delete(leadAssignments)
        .where(inArray(leadAssignments.operatorId, targetIds));
      await tx
        .update(leadAssignments)
        .set({ assignedBy: founder.id })
        .where(inArray(leadAssignments.assignedBy, targetIds));
      await tx
        .delete(callHistory)
        .where(inArray(callHistory.operatorId, targetIds));
      await tx
        .update(leadStatusHistory)
        .set({ changedBy: founder.id })
        .where(inArray(leadStatusHistory.changedBy, targetIds));
      await tx
        .update(socialReviews)
        .set({ submittedBy: founder.id })
        .where(inArray(socialReviews.submittedBy, targetIds));
      await tx
        .update(onlinePresenceReviews)
        .set({ submittedBy: founder.id })
        .where(inArray(onlinePresenceReviews.submittedBy, targetIds));

      await tx.delete(users).where(inArray(users.id, targetIds));
    });

    return NextResponse.json({ ok: true, removedCount: targetIds.length });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
