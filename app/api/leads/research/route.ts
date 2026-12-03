import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { leads, socialReviews } from "@/lib/db/schema";
import {
  apiErrorResponse,
  requireAuth,
  requireFounder,
  requireLeadAccess,
} from "@/lib/auth/guards";
import { verifyWebsiteAvailability } from "@/lib/verification/website-check";
import {
  discoverBusinessPresence,
  isSearchProviderConfigured,
} from "@/lib/discovery/search-provider";

export async function GET() {
  try {
    const { db } = await requireFounder();
    const rows = await db
      .select({
        id: leads.id,
        businessName: leads.businessName,
        businessCategory: leads.businessCategory,
        city: leads.city,
        websiteUrl: leads.websiteUrl,
        websiteStatus: leads.websiteStatus,
        googleMapsUrl: leads.googleMapsUrl,
        instagramUrl: leads.instagramUrl,
        facebookUrl: leads.facebookUrl,
        leadStatus: leads.leadStatus,
      })
      .from(leads)
      .orderBy(desc(leads.createdAt));

    return NextResponse.json({
      leads: rows,
      searchProviderConfigured: isSearchProviderConfigured(),
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      leadId?: string;
      testUrl?: string;
      mode?: "verify_website" | "discover_all";
    } | null;

    // Operators can verify websites for their own assigned leads; batch/testUrl requires Founder or Auth
    const { db, user } = body?.leadId
      ? await requireAuth()
      : await requireFounder();

    if (body?.leadId) {
      await requireLeadAccess(db, user, body.leadId);
    }

    // Quick standalone URL check tool
    if (body?.testUrl) {
      const check = await verifyWebsiteAvailability(body.testUrl);
      return NextResponse.json({ check });
    }

    const mode = body?.mode || "verify_website";
    const targetLeads = body?.leadId
      ? await db.select().from(leads).where(eq(leads.id, body.leadId)).limit(1)
      : await db.select().from(leads).orderBy(desc(leads.createdAt)).limit(10);

    if (targetLeads.length === 0) {
      return NextResponse.json({ error: "No leads found" }, { status: 404 });
    }

    const now = new Date().toISOString();
    let updatedCount = 0;
    let providerMessage: string | undefined;

    for (const lead of targetLeads) {
      let nextWebsiteUrl = lead.websiteUrl;
      let nextWebsiteStatus = lead.websiteStatus;
      let nextInstagramUrl = lead.instagramUrl;
      let nextFacebookUrl = lead.facebookUrl;

      if (mode === "discover_all") {
        const discovery = await discoverBusinessPresence(
          lead.businessName,
          lead.city,
          lead.businessCategory
        );
        if (!discovery.configured && discovery.message) {
          providerMessage = discovery.message;
        }
        if (discovery.websiteUrl && !nextWebsiteUrl) {
          nextWebsiteUrl = discovery.websiteUrl;
        }
        if (discovery.instagramUrl && !nextInstagramUrl) {
          nextInstagramUrl = discovery.instagramUrl;
          await db.insert(socialReviews).values({
            id: crypto.randomUUID(),
            leadId: lead.id,
            platform: "INSTAGRAM",
            submittedUrl: discovery.instagramUrl,
            verificationStatus: "PENDING",
            reviewNotes: `Candidate discovered via ${discovery.provider ?? "search"}`,
            reviewedBy: null,
            submittedBy: user.id,
            createdAt: now,
            updatedAt: now,
          });
        }
        if (discovery.facebookUrl && !nextFacebookUrl) {
          nextFacebookUrl = discovery.facebookUrl;
          await db.insert(socialReviews).values({
            id: crypto.randomUUID(),
            leadId: lead.id,
            platform: "FACEBOOK",
            submittedUrl: discovery.facebookUrl,
            verificationStatus: "PENDING",
            reviewNotes: `Candidate discovered via ${discovery.provider ?? "search"}`,
            reviewedBy: null,
            submittedBy: user.id,
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      if (nextWebsiteUrl) {
        const check = await verifyWebsiteAvailability(nextWebsiteUrl);
        nextWebsiteStatus = check.websiteStatus;
        if (check.finalUrl) {
          nextWebsiteUrl = check.finalUrl;
        }
      } else {
        nextWebsiteStatus = "NOT_FOUND";
      }

      await db
        .update(leads)
        .set({
          websiteUrl: nextWebsiteUrl,
          websiteStatus: nextWebsiteStatus,
          instagramUrl: nextInstagramUrl,
          facebookUrl: nextFacebookUrl,
          updatedAt: now,
        })
        .where(eq(leads.id, lead.id));

      updatedCount += 1;
    }

    return NextResponse.json({
      ok: true,
      updatedCount,
      message: providerMessage,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
