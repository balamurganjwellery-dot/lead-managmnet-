import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import {
  followUps,
  leadAssignments,
  leads,
  users,
} from "@/lib/db/schema";
import { apiErrorResponse, requireAuth } from "@/lib/auth/guards";
import { createLeadSchema } from "@/lib/validation/schemas";
import { normalizePhone } from "@/lib/excel/parse-leads";

export async function GET(req: NextRequest) {
  try {
    const { db, user } = await requireAuth();
    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get("status");
    const operatorFilter = searchParams.get("operatorId");
    const presenceFilter = searchParams.get("presence");
    const campaignFilter = searchParams.get("campaignId");
    const search = (searchParams.get("search") || "").trim().toLowerCase();

    const allLeads = await db
      .select()
      .from(leads)
      .orderBy(desc(leads.createdAt));

    const activeAssignments = await db
      .select({
        leadId: leadAssignments.leadId,
        operatorId: leadAssignments.operatorId,
        operatorName: users.name,
        operatorEmail: users.email,
      })
      .from(leadAssignments)
      .innerJoin(users, eq(leadAssignments.operatorId, users.id))
      .where(eq(leadAssignments.isActive, true));

    const assignmentByLead = new Map(
      activeAssignments.map((a) => [
        a.leadId,
        { id: a.operatorId, name: a.operatorName, email: a.operatorEmail },
      ])
    );

    const pendingFollowUps = await db
      .select({
        leadId: followUps.leadId,
        followUpDate: followUps.followUpDate,
        notes: followUps.notes,
      })
      .from(followUps)
      .where(eq(followUps.status, "PENDING"));

    const followUpByLead = new Map<
      string,
      { date: string; notes: string | null }
    >();
    for (const f of pendingFollowUps) {
      const prev = followUpByLead.get(f.leadId);
      if (!prev || f.followUpDate < prev.date) {
        followUpByLead.set(f.leadId, { date: f.followUpDate, notes: f.notes });
      }
    }

    let result = allLeads.map((l) => ({
      ...l,
      assignedOperator: assignmentByLead.get(l.id) ?? null,
      nextFollowUpDate: followUpByLead.get(l.id)?.date ?? null,
      lastRemarks: followUpByLead.get(l.id)?.notes ?? l.notes ?? null,
    }));

    // Enforce Operator isolation on server
    if (user.role === "OPERATOR") {
      result = result.filter((l) => l.assignedOperator?.id === user.id);
    } else if (operatorFilter) {
      if (operatorFilter === "UNASSIGNED") {
        result = result.filter((l) => !l.assignedOperator);
      } else if (operatorFilter === "ASSIGNED") {
        result = result.filter((l) => Boolean(l.assignedOperator));
      } else {
        result = result.filter((l) => l.assignedOperator?.id === operatorFilter);
      }
    }

    if (statusFilter && statusFilter !== "ALL") {
      result = result.filter((l) => l.leadStatus === statusFilter);
    }

    if (campaignFilter) {
      result = result.filter((l) => l.campaignId === campaignFilter);
    }

    if (presenceFilter === "NO_ONLINE_PRESENCE") {
      result = result.filter(
        (l) => !l.websiteUrl && !l.instagramUrl && !l.facebookUrl
      );
    } else if (presenceFilter === "NO_WEBSITE") {
      result = result.filter((l) => !l.websiteUrl);
    }

    if (search) {
      result = result.filter(
        (l) =>
          l.businessName.toLowerCase().includes(search) ||
          l.businessCategory.toLowerCase().includes(search) ||
          l.city.toLowerCase().includes(search) ||
          l.phone.toLowerCase().includes(search)
      );
    }

    return NextResponse.json({ leads: result });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { db, user } = await requireAuth();
    const body = await req.json().catch(() => null);
    const parsed = createLeadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid lead payload" },
        { status: 400 }
      );
    }

    const normalizedNew = normalizePhone(parsed.data.phone);
    if (normalizedNew.length < 7 || normalizedNew.length > 15) {
      return NextResponse.json(
        { error: "Phone number must have 7 to 15 digits." },
        { status: 400 }
      );
    }

    // Prevent duplicate phone numbers
    const existingPhones = await db.select({ phone: leads.phone }).from(leads);
    if (existingPhones.some((r) => normalizePhone(r.phone) === normalizedNew)) {
      return NextResponse.json(
        { error: "A lead with this phone number already exists." },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    // Operators automatically get assigned to leads they add; Founders can optionally assign
    const targetOperatorId =
      user.role === "OPERATOR"
        ? user.id
        : parsed.data.assignToOperatorId || null;

    await db.transaction(async (tx) => {
      await tx.insert(leads).values({
        id,
        businessName: parsed.data.businessName?.trim() || parsed.data.phone,
        businessCategory: parsed.data.businessCategory || "",
        ownerName: parsed.data.ownerName ?? null,
        phone: parsed.data.phone,
        alternatePhone: parsed.data.alternatePhone ?? null,
        city: parsed.data.city || "",
        address: parsed.data.address ?? null,
        googleMapsUrl: parsed.data.googleMapsUrl ?? null,
        websiteUrl: parsed.data.websiteUrl ?? null,
        websiteStatus:
          parsed.data.websiteStatus ||
          (parsed.data.websiteUrl ? "FOUND" : "NOT_FOUND"),
        instagramUrl: parsed.data.instagramUrl ?? null,
        facebookUrl: parsed.data.facebookUrl ?? null,
        leadStatus: parsed.data.leadStatus ?? "NEW",
        priority: parsed.data.priority ?? "MEDIUM",
        notes: parsed.data.notes ?? null,
        createdBy: user.id,
        createdAt: now,
        updatedAt: now,
      });

      if (targetOperatorId) {
        await tx.insert(leadAssignments).values({
          id: crypto.randomUUID(),
          leadId: id,
          operatorId: targetOperatorId,
          assignedBy: user.id,
          assignedAt: now,
          isActive: true,
        });
      }
    });

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function DELETE() {
  try {
    const { db, user } = await requireAuth();

    if (user.role === "FOUNDER") {
      await db.delete(leads);
      return NextResponse.json({ ok: true, scope: "ALL" });
    }

    // Operator: delete all leads actively assigned to this operator or created by them
    const assigned = await db
      .select({ leadId: leadAssignments.leadId })
      .from(leadAssignments)
      .where(
        and(
          eq(leadAssignments.operatorId, user.id),
          eq(leadAssignments.isActive, true)
        )
      );

    const created = await db
      .select({ id: leads.id })
      .from(leads)
      .where(eq(leads.createdBy, user.id));

    const targetIds = Array.from(
      new Set([
        ...assigned.map((a) => a.leadId),
        ...created.map((c) => c.id),
      ])
    );

    if (targetIds.length === 0) {
      return NextResponse.json({ ok: true, deletedCount: 0 });
    }

    await db
      .delete(leads)
      .where(
        or(inArray(leads.id, targetIds), eq(leads.createdBy, user.id))
      );

    return NextResponse.json({ ok: true, deletedCount: targetIds.length });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
