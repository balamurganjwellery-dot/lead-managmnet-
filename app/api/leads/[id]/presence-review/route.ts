import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { leads, onlinePresenceReviews } from "@/lib/db/schema";
import {
  apiErrorResponse,
  requireAuth,
  requireLeadAccess,
} from "@/lib/auth/guards";
import { presenceReviewSchema } from "@/lib/validation/schemas";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { db, user } = await requireAuth();
    const { id: leadId } = await context.params;
    await requireLeadAccess(db, user, leadId);

    const body = await req.json().catch(() => null);
    const parsed = presenceReviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review payload" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    await db.insert(onlinePresenceReviews).values({
      id,
      leadId,
      googleMapsUrl: parsed.data.googleMapsUrl ?? null,
      websitePresence: parsed.data.websitePresence,
      businessProfileStatus: parsed.data.businessProfileStatus,
      reviewNotes: parsed.data.reviewNotes ?? null,
      reviewedBy: user.role === "FOUNDER" ? user.id : null,
      submittedBy: user.id,
      createdAt: now,
      updatedAt: now,
    });

    if (parsed.data.googleMapsUrl) {
      await db
        .update(leads)
        .set({ googleMapsUrl: parsed.data.googleMapsUrl, updatedAt: now })
        .where(eq(leads.id, leadId));
    }

    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
