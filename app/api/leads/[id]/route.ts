import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import {
  callHistory,
  followUps,
  leadAssignments,
  leadStatusHistory,
  leads,
  onlinePresenceReviews,
  socialReviews,
  users,
} from "@/lib/db/schema";
import {
  apiErrorResponse,
  requireAuth,
  requireLeadAccess,
} from "@/lib/auth/guards";
import { leadStatusSchema } from "@/lib/validation/schemas";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { db, user } = await requireAuth();
    const { id } = await context.params;
    await requireLeadAccess(db, user, id);

    const rows = await db
      .select()
      .from(leads)
      .where(eq(leads.id, id))
      .limit(1);

    if (rows.length === 0) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const calls = await db
      .select({
        id: callHistory.id,
        leadId: callHistory.leadId,
        operatorId: callHistory.operatorId,
        operatorName: users.name,
        callStatus: callHistory.callStatus,
        callNotes: callHistory.callNotes,
        callDuration: callHistory.callDuration,
        calledAt: callHistory.calledAt,
      })
      .from(callHistory)
      .innerJoin(users, eq(callHistory.operatorId, users.id))
      .where(eq(callHistory.leadId, id))
      .orderBy(desc(callHistory.calledAt));

    const statusHist = await db
      .select({
        id: leadStatusHistory.id,
        previousStatus: leadStatusHistory.previousStatus,
        newStatus: leadStatusHistory.newStatus,
        changedByName: users.name,
        changeReason: leadStatusHistory.changeReason,
        changedAt: leadStatusHistory.changedAt,
      })
      .from(leadStatusHistory)
      .innerJoin(users, eq(leadStatusHistory.changedBy, users.id))
      .where(eq(leadStatusHistory.leadId, id))
      .orderBy(desc(leadStatusHistory.changedAt));

    const leadFollowUps = await db
      .select()
      .from(followUps)
      .where(eq(followUps.leadId, id))
      .orderBy(desc(followUps.createdAt));

    const socials = await db
      .select()
      .from(socialReviews)
      .where(eq(socialReviews.leadId, id))
      .orderBy(desc(socialReviews.createdAt));

    const presence = await db
      .select()
      .from(onlinePresenceReviews)
      .where(eq(onlinePresenceReviews.leadId, id))
      .orderBy(desc(onlinePresenceReviews.createdAt));

    const assignments = await db
      .select({
        id: leadAssignments.id,
        operatorId: leadAssignments.operatorId,
        operatorName: users.name,
        isActive: leadAssignments.isActive,
        assignedAt: leadAssignments.assignedAt,
      })
      .from(leadAssignments)
      .innerJoin(users, eq(leadAssignments.operatorId, users.id))
      .where(eq(leadAssignments.leadId, id))
      .orderBy(desc(leadAssignments.assignedAt));

    return NextResponse.json({
      lead: rows[0],
      callHistory: calls,
      statusHistory: statusHist,
      followUps: leadFollowUps,
      socialReviews: socials,
      onlinePresenceReviews: presence,
      assignments,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { db, user } = await requireAuth();
    const { id } = await context.params;
    await requireLeadAccess(db, user, id);

    const body = (await req.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const existing = await db
      .select()
      .from(leads)
      .where(eq(leads.id, id))
      .limit(1);
    if (existing.length === 0) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const currentLead = existing[0];
    const now = new Date().toISOString();

    const fieldUpdates: Partial<typeof leads.$inferInsert> = {};
    if (typeof body.businessName === "string" && body.businessName.trim()) {
      fieldUpdates.businessName = body.businessName.trim().slice(0, 200);
    }
    if (typeof body.businessCategory === "string") {
      fieldUpdates.businessCategory = body.businessCategory.trim().slice(0, 120);
    }
    if (typeof body.city === "string") {
      fieldUpdates.city = body.city.trim().slice(0, 120);
    }
    if (typeof body.ownerName === "string") {
      fieldUpdates.ownerName = body.ownerName.trim().slice(0, 120) || null;
    }
    if (typeof body.websiteUrl === "string") {
      const w = body.websiteUrl.trim();
      fieldUpdates.websiteUrl = w
        ? /^https?:\/\//i.test(w)
          ? w
          : `https://${w}`
        : null;
      fieldUpdates.websiteStatus = fieldUpdates.websiteUrl ? "FOUND" : "NOT_FOUND";
    }
    if (typeof body.googleMapsUrl === "string") {
      const g = body.googleMapsUrl.trim();
      fieldUpdates.googleMapsUrl = g || null;
    }
    if (typeof body.instagramUrl === "string") {
      const ig = body.instagramUrl.trim();
      fieldUpdates.instagramUrl = ig || null;
    }
    if (typeof body.facebookUrl === "string") {
      const fb = body.facebookUrl.trim();
      fieldUpdates.facebookUrl = fb || null;
    }

    if (Object.keys(fieldUpdates).length > 0) {
      await db
        .update(leads)
        .set({ ...fieldUpdates, updatedAt: now })
        .where(eq(leads.id, id));
    }

    if (body.leadStatus !== undefined) {
      const parsedStatus = leadStatusSchema.safeParse(body.leadStatus);
      if (!parsedStatus.success) {
        return NextResponse.json(
          { error: "Invalid lead status value" },
          { status: 400 }
        );
      }

      if (parsedStatus.data !== currentLead.leadStatus) {
        await db.transaction(async (tx) => {
          await tx
            .update(leads)
            .set({ leadStatus: parsedStatus.data, updatedAt: now })
            .where(eq(leads.id, id));
          await tx.insert(leadStatusHistory).values({
            id: crypto.randomUUID(),
            leadId: id,
            previousStatus: currentLead.leadStatus,
            newStatus: parsedStatus.data,
            changedBy: user.id,
            changeReason:
              typeof body.changeReason === "string"
                ? body.changeReason.slice(0, 500)
                : "Status updated",
            changedAt: now,
          });
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { db, user } = await requireAuth();
    const { id } = await context.params;
    await requireLeadAccess(db, user, id);

    const existing = await db
      .select({ id: leads.id })
      .from(leads)
      .where(eq(leads.id, id))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    await db.delete(leads).where(eq(leads.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
