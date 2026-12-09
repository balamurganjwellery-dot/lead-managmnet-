import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { campaigns, leads, scraperWorkers, scrapingJobs } from "@/lib/db/schema";
import { requireFounder } from "@/lib/auth/guards";

const createCampaignSchema = z.object({
  campaignName: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  location: z.string().trim().min(2).max(80),
  state: z.string().trim().max(80).optional().default(""),
  keywords: z.string().trim().max(160).optional().default(""),
  websiteFilter: z
    .enum(["ALL", "NO_WEBSITE", "NO_WEBSITE_NO_SOCIAL", "HAS_WEBSITE"])
    .optional()
    .default("ALL"),
  targetCount: z.coerce.number().int().min(1).max(200).default(50),
});

function buildGoogleMapsSearchUrl(
  category: string,
  location: string,
  state?: string,
  keywords?: string
) {
  const q = [category, keywords, location, state]
    .map((s) => s?.trim())
    .filter(Boolean)
    .join(" ");
  return `https://www.google.com/maps/search/${encodeURIComponent(q)}`;
}

async function isLocalWorkerOnline(db: Awaited<ReturnType<typeof getDb>>) {
  const workers = await db.select().from(scraperWorkers);
  const cutoff = Date.now() - 45_000;
  return workers.some((w) => new Date(w.lastHeartbeatAt).getTime() >= cutoff);
}

export async function GET() {
  const auth = await requireFounder();
  if ("error" in auth && auth.error) return auth.error as NextResponse;

  const db = await getDb();
  const [allCampaigns, allJobs, allLeads, workerConnected] = await Promise.all([
    db.select().from(campaigns).orderBy(desc(campaigns.createdAt)),
    db.select().from(scrapingJobs).orderBy(desc(scrapingJobs.createdAt)),
    db.select({ id: leads.id, campaignId: leads.campaignId }).from(leads),
    isLocalWorkerOnline(db),
  ]);

  const leadCountByCampaign = new Map<string, number>();
  for (const l of allLeads) {
    if (l.campaignId) {
      leadCountByCampaign.set(
        l.campaignId,
        (leadCountByCampaign.get(l.campaignId) || 0) + 1
      );
    }
  }

  const jobsByCampaign = new Map<string, (typeof allJobs)[number]>();
  for (const j of allJobs) {
    if (!jobsByCampaign.has(j.campaignId)) {
      jobsByCampaign.set(j.campaignId, j);
    }
  }

  return NextResponse.json({
    workerConnected,
    campaigns: allCampaigns.map((c) => ({
      ...c,
      savedLeadsCount: leadCountByCampaign.get(c.id) || 0,
      latestJob: jobsByCampaign.get(c.id) || null,
    })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireFounder();
  if ("error" in auth && auth.error) return auth.error as NextResponse;

  const body = await req.json().catch(() => null);
  const parsed = createCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fill in Campaign Name, Category, Location, and Target (1-200)." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const {
    campaignName,
    category,
    location,
    state,
    keywords,
    websiteFilter,
    targetCount,
  } = parsed.data;

  // Prevent duplicate active campaign execution for same category + location
  const existingActive = await db
    .select()
    .from(campaigns)
    .where(
      and(
        eq(campaigns.category, category),
        eq(campaigns.location, location),
        inArray(campaigns.status, ["QUEUED", "RUNNING"])
      )
    )
    .limit(1);

  if (existingActive.length > 0) {
    return NextResponse.json(
      {
        error: `A campaign for "${category}" in "${location}" is already ${existingActive[0].status.toLowerCase()}. Stop or wait for it to finish.`,
      },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  const campaignId = `cmp_${crypto.randomUUID()}`;
  const jobId = `job_${crypto.randomUUID()}`;
  const manualMapsUrl = buildGoogleMapsSearchUrl(
    category,
    location,
    state,
    keywords
  );

  await db.insert(campaigns).values({
    id: campaignId,
    campaignName,
    category,
    location,
    state: state || null,
    keywords: keywords || null,
    websiteFilter,
    targetCount,
    status: "QUEUED",
    createdBy: auth.user.id,
    createdAt: now,
    updatedAt: now,
  });

  await db.insert(scrapingJobs).values({
    id: jobId,
    campaignId,
    status: "QUEUED",
    totalFound: 0,
    totalProcessed: 0,
    failedCount: 0,
    manualMapsUrl,
    errorLogs: JSON.stringify([
      `[${now}] Job queued for "${category}" in "${location}" (target: ${targetCount}).`,
    ]),
    createdAt: now,
    updatedAt: now,
  });

  const workerConnected = await isLocalWorkerOnline(db);

  return NextResponse.json(
    {
      campaign: {
        id: campaignId,
        campaignName,
        category,
        location,
        state: state || null,
        keywords: keywords || null,
        websiteFilter,
        targetCount,
        status: "QUEUED",
        createdAt: now,
      },
      job: {
        id: jobId,
        campaignId,
        status: "QUEUED",
        manualMapsUrl,
      },
      workerConnected,
    },
    { status: 201 }
  );
}
