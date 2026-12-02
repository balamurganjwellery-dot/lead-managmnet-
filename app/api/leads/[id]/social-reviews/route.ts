import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { leads, socialReviews } from "@/lib/db/schema";
import {
  apiErrorResponse,
  requireAuth,
  requireFounder,
  requireLeadAccess,
} from "@/lib/auth/guards";
import {
  socialReviewModerateSchema,
  socialReviewSubmitSchema,
} from "@/lib/validation/schemas";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { db, user } = await requireAuth();
    const { id: leadId } = await context.params;
    await requireLeadAccess(db, user, leadId);

    const body = await req.json().catch(() => null);
    const parsed = socialReviewSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid social review" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const reviewId = crypto.randomUUID();
    const verificationStatus = parsed.data.exists ? "PENDING" : "NOT_FOUND";

    await db.insert(socialReviews).values({
      id: reviewId,
      leadId,
      platform: parsed.data.platform,
      submittedUrl: parsed.data.submittedUrl ?? null,
      verificationStatus,
      reviewNotes: parsed.data.reviewNotes ?? null,
      reviewedBy: null,
      submittedBy: user.id,
      createdAt: now,
      updatedAt: now,
    });

    if (parsed.data.submittedUrl) {
      await db
        .update(leads)
        .set(
          parsed.data.platform === "INSTAGRAM"
            ? { instagramUrl: parsed.data.submittedUrl, updatedAt: now }
            : { facebookUrl: parsed.data.submittedUrl, updatedAt: now }
        )
        .where(eq(leads.id, leadId));
    }

    return NextResponse.json({ id: reviewId }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { db, user } = await requireFounder();
    const body = await req.json().catch(() => null);
    const parsed = socialReviewModerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid moderation data" },
        { status: 400 }
      );
    }

    await db
      .update(socialReviews)
      .set({
        verificationStatus: parsed.data.verificationStatus,
        reviewNotes: parsed.data.reviewNotes ?? null,
        reviewedBy: user.id,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(socialReviews.id, parsed.data.reviewId));

    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
