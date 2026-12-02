import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import {
  followUps,
  leadAssignments,
  leads,
  users,
} from "@/lib/db/schema";
import {
  apiErrorResponse,
  requireAuth,
  requireFounder,
} from "@/lib/auth/guards";
import { createLeadSchema } from "@/lib/validation/schemas";

export async function GET(req: NextRequest) {
  try {
    const { db, user } = await requireAuth();
    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get("status");
    const operatorFilter = searchParams.get("operatorId");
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
      } else {
        result = result.filter((l) => l.assignedOperator?.id === operatorFilter);
      }
    }

    if (statusFilter && statusFilter !== "ALL") {
      result = result.filter((l) => l.leadStatus === statusFilter);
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
    const { db, user } = await requireFounder();
    const body = await req.json().catch(() => null);
    const parsed = createLeadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid lead payload" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    await db.insert(leads).values({
      id,
      businessName: parsed.data.businessName,
      businessCategory: parsed.data.businessCategory,
      ownerName: parsed.data.ownerName ?? null,
      phone: parsed.data.phone,
      alternatePhone: parsed.data.alternatePhone ?? null,
      city: parsed.data.city,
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

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
