import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { campaigns, leads, scraperWorkers, scrapingJobs } from "@/lib/db/schema";
import { normalizePhone } from "@/lib/excel/parse-leads";
import { analyzePublicWebsite } from "@/lib/verification/website-check";
import { scoreLeadOpportunity } from "@/lib/ai/rule-scorer";

function isAuthorizedWorker(req: NextRequest): boolean {
  const expected =
    process.env.LOCAL_SCRAPER_SECRET || "zns-local-scraper-dev";
  const provided = req.headers.get("x-scraper-secret") || "";
  return Boolean(provided && provided === expected);
}

function normalizeDomain(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(
      /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`
    );
    return u.hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

function mapClassificationToLeadStatus(
  classification: string
): "NO_WEBSITE" | "HAS_WEBSITE" | "BROKEN_WEBSITE" | "SOCIAL_MEDIA_ONLY" | "NEW" {
  switch (classification) {
    case "NO_WEBSITE":
      return "NO_WEBSITE";
    case "HAS_WEBSITE":
      return "HAS_WEBSITE";
    case "BROKEN_INVALID":
      return "BROKEN_WEBSITE";
    case "SOCIAL_ONLY":
      return "SOCIAL_MEDIA_ONLY";
    default:
      return "NEW";
  }
}

export async function GET(req: NextRequest) {
  if (!isAuthorizedWorker(req)) {
    return NextResponse.json({ error: "Unauthorized worker" }, { status: 401 });
  }

  const db = await getDb();
  const now = new Date().toISOString();
  const workerId = req.nextUrl.searchParams.get("workerId") || "windows-local-1";
  const workerName =
    req.nextUrl.searchParams.get("workerName") || "Founder Windows PC";
  const activeJobId = req.nextUrl.searchParams.get("activeJobId");

  await db
    .insert(scraperWorkers)
    .values({
      id: workerId,
      workerName,
      status: "ONLINE",
      lastHeartbeatAt: now,
      capabilities: "playwright-google-maps,website-crawler",
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: scraperWorkers.id,
      set: {
        workerName,
        status: "ONLINE",
        lastHeartbeatAt: now,
        updatedAt: now,
      },
    });

  // If worker is running a job, tell it if Founder stopped it
  if (activeJobId) {
    const active = await db
      .select({ status: scrapingJobs.status })
      .from(scrapingJobs)
      .where(eq(scrapingJobs.id, activeJobId))
      .limit(1);
    return NextResponse.json({
      ok: true,
      activeJobStatus: active[0]?.status || null,
    });
  }

  // Otherwise pick next QUEUED job
  const queuedJobs = await db
    .select()
    .from(scrapingJobs)
    .where(eq(scrapingJobs.status, "QUEUED"))
    .orderBy(asc(scrapingJobs.createdAt))
    .limit(1);

  if (queuedJobs.length === 0) {
    return NextResponse.json({ ok: true, job: null });
  }

  const job = queuedJobs[0];
  const camp = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.id, job.campaignId))
    .limit(1);

  if (camp.length === 0) {
    return NextResponse.json({ ok: true, job: null });
  }

  const logs = job.errorLogs ? (JSON.parse(job.errorLogs) as string[]) : [];
  logs.push(`[${now}] Picked up by ${workerName}.`);

  await db
    .update(scrapingJobs)
    .set({
      status: "RUNNING",
      startedAt: job.startedAt || now,
      errorLogs: JSON.stringify(logs.slice(-50)),
      updatedAt: now,
    })
    .where(eq(scrapingJobs.id, job.id));

  await db
    .update(campaigns)
    .set({ status: "RUNNING", updatedAt: now })
    .where(eq(campaigns.id, job.campaignId));

  return NextResponse.json({
    ok: true,
    job: {
      id: job.id,
      campaignId: job.campaignId,
      campaignName: camp[0].campaignName,
      category: camp[0].category,
      location: camp[0].location,
      state: camp[0].state,
      keywords: camp[0].keywords,
      targetCount: camp[0].targetCount,
      manualMapsUrl: job.manualMapsUrl,
    },
  });
}

interface ScrapedLeadPayload {
  businessName: string;
  category?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  googleMapsUrl?: string;
  rating?: string;
  reviewCount?: number | null;
  websiteUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  sourceUrl?: string;
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedWorker(req)) {
    return NextResponse.json({ error: "Unauthorized worker" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    jobId?: string;
    status?: "RUNNING" | "COMPLETED" | "PARTIAL" | "FAILED" | "STOPPED" | "BLOCKED";
    totalFound?: number;
    totalProcessed?: number;
    failedCount?: number;
    errorMessage?: string;
    logLine?: string;
    leads?: ScrapedLeadPayload[];
  } | null;

  if (!body?.jobId) {
    return NextResponse.json({ error: "jobId is required" }, { status: 400 });
  }

  const db = await getDb();
  const existingJobs = await db
    .select()
    .from(scrapingJobs)
    .where(eq(scrapingJobs.id, body.jobId))
    .limit(1);

  if (existingJobs.length === 0) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const job = existingJobs[0];
  const campRows = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.id, job.campaignId))
    .limit(1);
  const campaign = campRows[0];

  let insertedCount = 0;
  let duplicateCount = 0;
  let skippedByFilterCount = 0;
  let failedBatchCount = 0;

  if (Array.isArray(body.leads) && body.leads.length > 0) {
    const existingLeads = await db
      .select({
        phone: leads.phone,
        businessName: leads.businessName,
        city: leads.city,
        websiteUrl: leads.websiteUrl,
      })
      .from(leads);

    const phoneSet = new Set(existingLeads.map((l) => normalizePhone(l.phone)));
    const nameCitySet = new Set(
      existingLeads.map(
        (l) =>
          `${l.businessName.trim().toLowerCase()}|${l.city.trim().toLowerCase()}`
      )
    );
    const domainSet = new Set(
      existingLeads
        .map((l) => normalizeDomain(l.websiteUrl))
        .filter((d): d is string => Boolean(d))
    );

    for (const item of body.leads) {
      try {
        const name = (item.businessName || "").trim();
        const normPhone = normalizePhone(item.phone || "");
        const city = (item.city || campaign?.location || "").trim();
        if (!name || normPhone.length < 7) {
          failedBatchCount++;
          continue;
        }

        const nameCityKey = `${name.toLowerCase()}|${city.toLowerCase()}`;
        const dom = normalizeDomain(item.websiteUrl);
        if (
          phoneSet.has(normPhone) ||
          nameCitySet.has(nameCityKey) ||
          (dom && domainSet.has(dom))
        ) {
          duplicateCount++;
          continue;
        }

        const crawl = await analyzePublicWebsite({
          websiteUrl: item.websiteUrl,
          instagramUrl: item.instagramUrl,
          facebookUrl: item.facebookUrl,
        });

        const wf = campaign?.websiteFilter || "ALL";
        const hasWebsite = Boolean(item.websiteUrl) &&
          crawl.classification !== "NO_WEBSITE" &&
          crawl.classification !== "SOCIAL_ONLY";
        const hasSocial = Boolean(
          item.instagramUrl ||
            item.facebookUrl ||
            crawl.socialLinks.instagram ||
            crawl.socialLinks.facebook
        );

        if (wf === "NO_WEBSITE" && hasWebsite) {
          skippedByFilterCount++;
          continue;
        }
        if (wf === "NO_WEBSITE_NO_SOCIAL" && (hasWebsite || hasSocial)) {
          skippedByFilterCount++;
          continue;
        }
        if (wf === "HAS_WEBSITE" && !hasWebsite) {
          skippedByFilterCount++;
          continue;
        }

        const score = scoreLeadOpportunity({
          businessName: name,
          category: item.category || campaign?.category || "Local Business",
          city,
          classification: crawl.classification,
          websiteTitle: crawl.title,
          metaDescription: crawl.metaDescription,
          rating: item.rating,
          reviewCount: item.reviewCount,
        });

        const now = new Date().toISOString();
        await db.insert(leads).values({
          id: `lead_${crypto.randomUUID()}`,
          businessName: name,
          businessCategory:
            item.category || campaign?.category || "Local Business",
          phone: normPhone,
          city,
          state: item.state || campaign?.state || null,
          address: item.address || null,
          googleMapsUrl: item.googleMapsUrl || null,
          rating: item.rating || null,
          reviewCount:
            typeof item.reviewCount === "number" ? item.reviewCount : null,
          websiteUrl: item.websiteUrl || null,
          websiteStatus: crawl.classification,
          websiteHttpStatus: crawl.statusCode ?? null,
          websiteTitle: crawl.title || null,
          websiteMetaDescription: crawl.metaDescription || null,
          instagramUrl:
            item.instagramUrl || crawl.socialLinks.instagram || null,
          facebookUrl: item.facebookUrl || crawl.socialLinks.facebook || null,
          leadStatus: mapClassificationToLeadStatus(crawl.classification),
          priority: score.priority,
          opportunityReason: score.opportunityReason,
          suggestedMessage: score.suggestedMessage,
          sourceUrl: item.sourceUrl || item.googleMapsUrl || null,
          scrapingStatus: "SCRAPED",
          campaignId: job.campaignId,
          createdAt: now,
          updatedAt: now,
        });

        phoneSet.add(normPhone);
        nameCitySet.add(nameCityKey);
        if (dom) domainSet.add(dom);
        insertedCount++;
      } catch {
        failedBatchCount++;
      }
    }
  }

  const now = new Date().toISOString();
  const logs = job.errorLogs ? (JSON.parse(job.errorLogs) as string[]) : [];
  if (body.logLine) {
    logs.push(`[${now}] ${body.logLine}`);
  }
  if (insertedCount > 0 || duplicateCount > 0 || skippedByFilterCount > 0) {
    logs.push(
      `[${now}] Saved ${insertedCount} new lead(s), skipped ${duplicateCount} duplicate(s)${
        skippedByFilterCount > 0
          ? `, filtered out ${skippedByFilterCount} by website preference`
          : ""
      }.`
    );
  }

  const nextStatus =
    job.status === "STOPPED" ? "STOPPED" : body.status || job.status;
  const isTerminal = ["COMPLETED", "PARTIAL", "FAILED", "STOPPED", "BLOCKED"].includes(
    nextStatus
  );

  await db
    .update(scrapingJobs)
    .set({
      status: nextStatus,
      totalFound:
        typeof body.totalFound === "number" ? body.totalFound : job.totalFound,
      totalProcessed:
        typeof body.totalProcessed === "number"
          ? body.totalProcessed
          : job.totalProcessed + insertedCount + duplicateCount,
      failedCount:
        typeof body.failedCount === "number"
          ? body.failedCount
          : job.failedCount + failedBatchCount,
      errorMessage: body.errorMessage ?? job.errorMessage,
      errorLogs: JSON.stringify(logs.slice(-50)),
      completedAt: isTerminal ? now : job.completedAt,
      updatedAt: now,
    })
    .where(eq(scrapingJobs.id, job.id));

  if (campaign) {
    const campaignStatus =
      nextStatus === "BLOCKED" ? "PARTIAL" : nextStatus;
    await db
      .update(campaigns)
      .set({ status: campaignStatus, updatedAt: now })
      .where(eq(campaigns.id, campaign.id));
  }

  return NextResponse.json({
    ok: true,
    insertedCount,
    duplicateCount,
    failedBatchCount,
    status: nextStatus,
  });
}
