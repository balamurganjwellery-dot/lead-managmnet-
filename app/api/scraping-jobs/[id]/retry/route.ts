import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { campaigns, scrapingJobs } from "@/lib/db/schema";
import { requireFounder } from "@/lib/auth/guards";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireFounder();
  if ("error" in auth && auth.error) return auth.error as NextResponse;

  const { id } = await context.params;
  const db = await getDb();

  const existing = await db
    .select()
    .from(scrapingJobs)
    .where(eq(scrapingJobs.id, id))
    .limit(1);

  if (existing.length === 0) {
    return NextResponse.json({ error: "Scraping job not found." }, { status: 404 });
  }

  const job = existing[0];
  const now = new Date().toISOString();
  const logs = job.errorLogs ? (JSON.parse(job.errorLogs) as string[]) : [];
  logs.push(`[${now}] Re-queued for retry by Founder (${auth.user.name}).`);

  await db
    .update(scrapingJobs)
    .set({
      status: "QUEUED",
      errorMessage: null,
      completedAt: null,
      errorLogs: JSON.stringify(logs.slice(-50)),
      updatedAt: now,
    })
    .where(eq(scrapingJobs.id, id));

  await db
    .update(campaigns)
    .set({ status: "QUEUED", updatedAt: now })
    .where(eq(campaigns.id, job.campaignId));

  return NextResponse.json({ ok: true, status: "QUEUED" });
}
