import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import {
  callHistory,
  followUps,
  leadAssignments,
  leads,
  users,
} from "@/lib/db/schema";
import { apiErrorResponse, requireFounder } from "@/lib/auth/guards";

export async function GET() {
  try {
    const { db } = await requireFounder();
    const today = new Date().toISOString().slice(0, 10);

    const [allLeads, activeAssignments, allCalls, pendingFollowUps, operators] =
      await Promise.all([
        db.select().from(leads),
        db
          .select()
          .from(leadAssignments)
          .where(eq(leadAssignments.isActive, true)),
        db.select().from(callHistory),
        db
          .select()
          .from(followUps)
          .where(eq(followUps.status, "PENDING")),
        db.select().from(users).where(eq(users.role, "OPERATOR")),
      ]);

    const assignedLeadIds = new Set(activeAssignments.map((a) => a.leadId));
    const leadMap = new Map(allLeads.map((l) => [l.id, l]));

    const operatorStats = operators.map((op) => {
      const opLeadIds = activeAssignments
        .filter((a) => a.operatorId === op.id)
        .map((a) => a.leadId);
      const opLeads = opLeadIds
        .map((id) => leadMap.get(id))
        .filter((l): l is NonNullable<typeof l> => Boolean(l));

      return {
        id: op.id,
        name: op.name,
        email: op.email,
        phone: op.phone,
        isActive: op.isActive,
        assignedCount: opLeadIds.length,
        callsCompleted: allCalls.filter((c) => c.operatorId === op.id).length,
        interestedCount: opLeads.filter((l) => l.leadStatus === "INTERESTED")
          .length,
        followUpsCount: pendingFollowUps.filter((f) => f.assignedTo === op.id)
          .length,
        meetingsScheduled: opLeads.filter(
          (l) => l.leadStatus === "MEETING_SCHEDULED"
        ).length,
      };
    });

    return NextResponse.json({
      summary: {
        totalLeads: allLeads.length,
        assignedLeads: assignedLeadIds.size,
        unassignedLeads: allLeads.length - assignedLeadIds.size,
        callsCompleted: allCalls.length,
        interestedLeads: allLeads.filter((l) => l.leadStatus === "INTERESTED")
          .length,
        followUpsDue: pendingFollowUps.filter((f) => f.followUpDate <= today)
          .length,
        meetingsScheduled: allLeads.filter(
          (l) => l.leadStatus === "MEETING_SCHEDULED"
        ).length,
        convertedLeads: allLeads.filter((l) => l.leadStatus === "CONVERTED")
          .length,
      },
      operatorStats,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
