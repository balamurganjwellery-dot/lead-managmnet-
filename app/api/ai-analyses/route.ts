import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { aiAnalyses, leadAssignments, leads } from "@/lib/db/schema";
import { apiErrorResponse, requireAuth } from "@/lib/auth/guards";

export async function GET() {
  try {
    const { db, user } = await requireAuth();

    const allLeads = await db
      .select()
      .from(leads)
      .orderBy(desc(leads.createdAt));

    const analyses = await db
      .select({
        leadId: aiAnalyses.leadId,
        updatedAt: aiAnalyses.updatedAt,
        sourceMode: aiAnalyses.sourceMode,
      })
      .from(aiAnalyses);

    const analysisMap = new Map(analyses.map((a) => [a.leadId, a]));

    let visibleLeads = allLeads;
    if (user.role === "OPERATOR") {
      const assigned = await db
        .select({ leadId: leadAssignments.leadId })
        .from(leadAssignments)
        .where(
          and(
            eq(leadAssignments.operatorId, user.id),
            eq(leadAssignments.isActive, true)
          )
        );
      const allowedIds = new Set(assigned.map((a) => a.leadId));
      visibleLeads = allLeads.filter((l) => allowedIds.has(l.id));
    }

    return NextResponse.json({
      items: visibleLeads.map((l) => ({
        id: l.id,
        businessName: l.businessName,
        businessCategory: l.businessCategory,
        city: l.city,
        websiteUrl: l.websiteUrl,
        instagramUrl: l.instagramUrl,
        googleMapsUrl: l.googleMapsUrl,
        leadStatus: l.leadStatus,
        analyzedAt: analysisMap.get(l.id)?.updatedAt ?? null,
      })),
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
