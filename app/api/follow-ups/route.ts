import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { followUps, leads, users } from "@/lib/db/schema";
import {
  apiErrorResponse,
  AuthError,
  requireAuth,
  requireLeadAccess,
} from "@/lib/auth/guards";
import {
  createFollowUpSchema,
  updateFollowUpSchema,
} from "@/lib/validation/schemas";

export async function GET() {
  try {
    const { db, user } = await requireAuth();

    const baseQuery = db
      .select({
        id: followUps.id,
        leadId: followUps.leadId,
        assignedTo: followUps.assignedTo,
        followUpDate: followUps.followUpDate,
        followUpTime: followUps.followUpTime,
        notes: followUps.notes,
        status: followUps.status,
        createdAt: followUps.createdAt,
        businessName: leads.businessName,
        phone: leads.phone,
        city: leads.city,
        leadStatus: leads.leadStatus,
        operatorName: users.name,
      })
      .from(followUps)
      .innerJoin(leads, eq(followUps.leadId, leads.id))
      .innerJoin(users, eq(followUps.assignedTo, users.id));

    const rows =
      user.role === "FOUNDER"
        ? await baseQuery.orderBy(asc(followUps.followUpDate))
        : await baseQuery
            .where(eq(followUps.assignedTo, user.id))
            .orderBy(asc(followUps.followUpDate));

    return NextResponse.json({ followUps: rows });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { db, user } = await requireAuth();
    const body = await req.json().catch(() => null);
    const parsed = createFollowUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid follow-up" },
        { status: 400 }
      );
    }

    await requireLeadAccess(db, user, parsed.data.leadId);
    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    await db.insert(followUps).values({
      id,
      leadId: parsed.data.leadId,
      assignedTo: user.id,
      followUpDate: parsed.data.followUpDate,
      followUpTime: parsed.data.followUpTime ?? null,
      notes: parsed.data.notes ?? null,
      status: "PENDING",
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { db, user } = await requireAuth();
    const body = await req.json().catch(() => null);
    const parsed = updateFollowUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update" },
        { status: 400 }
      );
    }

    const existing = await db
      .select()
      .from(followUps)
      .where(eq(followUps.id, parsed.data.followUpId))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: "Follow-up not found" },
        { status: 404 }
      );
    }

    if (user.role !== "FOUNDER" && existing[0].assignedTo !== user.id) {
      throw new AuthError("Forbidden. You cannot edit this follow-up.", 403);
    }

    await db
      .update(followUps)
      .set({
        followUpDate: parsed.data.followUpDate ?? existing[0].followUpDate,
        followUpTime:
          parsed.data.followUpTime !== undefined
            ? parsed.data.followUpTime
            : existing[0].followUpTime,
        notes:
          parsed.data.notes !== undefined
            ? parsed.data.notes
            : existing[0].notes,
        status: parsed.data.status ?? existing[0].status,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(followUps.id, parsed.data.followUpId));

    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
