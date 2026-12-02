import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import {
  callHistory,
  followUps,
  leadStatusHistory,
  leads,
} from "@/lib/db/schema";
import {
  apiErrorResponse,
  requireAuth,
  requireLeadAccess,
} from "@/lib/auth/guards";
import { logCallSchema } from "@/lib/validation/schemas";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { db, user } = await requireAuth();
    const { id: leadId } = await context.params;
    await requireLeadAccess(db, user, leadId);

    const body = await req.json().catch(() => null);
    const parsed = logCallSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid call data" },
        { status: 400 }
      );
    }

    const existing = await db
      .select()
      .from(leads)
      .where(eq(leads.id, leadId))
      .limit(1);
    if (existing.length === 0) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const currentLead = existing[0];
    const now = new Date().toISOString();
    const callId = crypto.randomUUID();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const statements: any[] = [
      db.insert(callHistory).values({
        id: callId,
        leadId,
        operatorId: user.id,
        callStatus: parsed.data.callStatus,
        callNotes: parsed.data.callNotes ?? null,
        callDuration: parsed.data.callDuration ?? null,
        calledAt: now,
        createdAt: now,
      }),
      db
        .update(leads)
        .set({
          leadStatus: parsed.data.newLeadStatus,
          notes: parsed.data.callNotes ?? currentLead.notes,
          updatedAt: now,
        })
        .where(eq(leads.id, leadId)),
    ];

    if (parsed.data.newLeadStatus !== currentLead.leadStatus) {
      statements.push(
        db.insert(leadStatusHistory).values({
          id: crypto.randomUUID(),
          leadId,
          previousStatus: currentLead.leadStatus,
          newStatus: parsed.data.newLeadStatus,
          changedBy: user.id,
          changeReason: `Call logged (${parsed.data.callStatus})`,
          changedAt: now,
        })
      );
    }

    if (parsed.data.nextFollowUpDate) {
      statements.push(
        db.insert(followUps).values({
          id: crypto.randomUUID(),
          leadId,
          assignedTo: user.id,
          followUpDate: parsed.data.nextFollowUpDate,
          followUpTime: parsed.data.nextFollowUpTime ?? null,
          notes: parsed.data.callNotes ?? null,
          status: "PENDING",
          createdAt: now,
          updatedAt: now,
        })
      );
    }

    await db.batch(statements as [typeof statements[0], ...typeof statements]);

    return NextResponse.json({ ok: true, callId }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
