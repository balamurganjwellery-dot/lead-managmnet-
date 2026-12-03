import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { callHistory, leads } from "@/lib/db/schema";
import { apiErrorResponse, requireAuth } from "@/lib/auth/guards";

export async function GET() {
  try {
    const { db, user } = await requireAuth();

    const baseQuery = db
      .select({
        id: callHistory.id,
        leadId: callHistory.leadId,
        callStatus: callHistory.callStatus,
        callNotes: callHistory.callNotes,
        calledAt: callHistory.calledAt,
        businessName: leads.businessName,
        phone: leads.phone,
        city: leads.city,
        leadStatus: leads.leadStatus,
      })
      .from(callHistory)
      .innerJoin(leads, eq(callHistory.leadId, leads.id));

    const rows =
      user.role === "FOUNDER"
        ? await baseQuery.orderBy(desc(callHistory.calledAt)).limit(50)
        : await baseQuery
            .where(eq(callHistory.operatorId, user.id))
            .orderBy(desc(callHistory.calledAt))
            .limit(50);

    return NextResponse.json({ calls: rows });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
