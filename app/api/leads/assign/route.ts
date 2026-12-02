import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { leadAssignments, users } from "@/lib/db/schema";
import { apiErrorResponse, requireFounder } from "@/lib/auth/guards";
import { assignLeadsSchema } from "@/lib/validation/schemas";

export async function POST(req: NextRequest) {
  try {
    const { db, user } = await requireFounder();
    const body = await req.json().catch(() => null);
    const parsed = assignLeadsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid assignment data" },
        { status: 400 }
      );
    }

    const { operatorId, leadIds } = parsed.data;

    // Verify operator exists, is OPERATOR role, and is active
    const opRows = await db
      .select()
      .from(users)
      .where(and(eq(users.id, operatorId), eq(users.role, "OPERATOR")))
      .limit(1);

    if (opRows.length === 0) {
      return NextResponse.json(
        { error: "Operator not found" },
        { status: 404 }
      );
    }
    if (!opRows[0].isActive) {
      return NextResponse.json(
        { error: "Cannot assign leads to an inactive operator." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    // Preserve previous assignment history by setting isActive = false
    // Chunked to stay under Cloudflare D1's 100 SQL bound parameter limit
    const DEACTIVATE_CHUNK = 50;
    for (let i = 0; i < leadIds.length; i += DEACTIVATE_CHUNK) {
      const chunk = leadIds.slice(i, i + DEACTIVATE_CHUNK);
      await db
        .update(leadAssignments)
        .set({ isActive: false })
        .where(
          and(
            inArray(leadAssignments.leadId, chunk),
            eq(leadAssignments.isActive, true)
          )
        );
    }

    // lead_assignments has 6 columns -> max 15 rows per insert (90 params)
    const INSERT_CHUNK = 15;
    for (let i = 0; i < leadIds.length; i += INSERT_CHUNK) {
      const chunk = leadIds.slice(i, i + INSERT_CHUNK);
      await db.insert(leadAssignments).values(
        chunk.map((leadId) => ({
          id: crypto.randomUUID(),
          leadId,
          operatorId,
          assignedBy: user.id,
          assignedAt: now,
          isActive: true,
        }))
      );
    }

    return NextResponse.json({
      ok: true,
      assignedCount: leadIds.length,
      operatorName: opRows[0].name,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
