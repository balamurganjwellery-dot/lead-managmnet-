import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import {
  callHistory,
  followUps,
  leadAssignments,
  leads,
} from "@/lib/db/schema";
import { apiErrorResponse, requireAuth } from "@/lib/auth/guards";

export async function GET() {
  try {
    const { db, user } = await requireAuth();
    const today = new Date().toISOString().slice(0, 10);

    const assignments = await db
      .select({
        leadId: leadAssignments.leadId,
        assignedAt: leadAssignments.assignedAt,
      })
      .from(leadAssignments)
      .where(
        and(
          eq(leadAssignments.operatorId, user.id),
          eq(leadAssignments.isActive, true)
        )
      )
      .orderBy(desc(leadAssignments.assignedAt));

    const allLeads = await db.select().from(leads);
    const leadMap = new Map(allLeads.map((l) => [l.id, l]));

    const myLeads = assignments
      .map((a) => leadMap.get(a.leadId))
      .filter((l): l is NonNullable<typeof l> => Boolean(l));

    const myCalls = await db
      .select()
      .from(callHistory)
      .where(eq(callHistory.operatorId, user.id));

    const myFollowUps = await db
      .select()
      .from(followUps)
      .where(
        and(eq(followUps.assignedTo, user.id), eq(followUps.status, "PENDING"))
      );

    return NextResponse.json({
      summary: {
        assignedLeads: myLeads.length,
        todaysCalls: myCalls.filter((c) => c.calledAt.startsWith(today)).length,
        completedCalls: myCalls.length,
        pendingFollowUps: myFollowUps.length,
        interestedLeads: myLeads.filter((l) => l.leadStatus === "INTERESTED")
          .length,
        meetingsScheduled: myLeads.filter(
          (l) => l.leadStatus === "MEETING_SCHEDULED"
        ).length,
      },
      todayLeads: myLeads.slice(0, 6),
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
