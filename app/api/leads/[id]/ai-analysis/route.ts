import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { aiAnalyses, leads } from "@/lib/db/schema";
import {
  apiErrorResponse,
  requireAuth,
  requireLeadAccess,
} from "@/lib/auth/guards";
import { analyzeLeadWithAI } from "@/lib/ai/analyze-lead";

function serializeAnalysis(row: typeof aiAnalyses.$inferSelect) {
  return {
    id: row.id,
    leadId: row.leadId,
    websiteSummary: row.websiteSummary,
    instagramSummary: row.instagramSummary,
    googleProfileSummary: row.googleProfileSummary,
    businessOverview: row.businessOverview,
    onlinePresence: row.onlinePresence,
    possibleImprovements: JSON.parse(row.possibleImprovements) as string[],
    servicesOffered: JSON.parse(row.servicesOffered) as string[],
    tamilScript: row.tamilScript,
    englishScript: row.englishScript,
    questions: JSON.parse(row.questions) as string[],
    objections: JSON.parse(row.objections) as {
      objection: string;
      answer: string;
    }[],
    whatsappMessage: row.whatsappMessage,
    sourceMode: row.sourceMode,
    updatedAt: row.updatedAt,
  };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { db, user } = await requireAuth();
    const { id: leadId } = await context.params;
    await requireLeadAccess(db, user, leadId);

    const existing = await db
      .select()
      .from(aiAnalyses)
      .where(eq(aiAnalyses.leadId, leadId))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({ analysis: null });
    }

    return NextResponse.json({ analysis: serializeAnalysis(existing[0]) });
  } catch (err) {
    return apiErrorResponse(err);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { db, user } = await requireAuth();
    const { id: leadId } = await context.params;
    await requireLeadAccess(db, user, leadId);

    const body = (await req.json().catch(() => null)) as {
      force?: boolean;
    } | null;

    const existing = await db
      .select()
      .from(aiAnalyses)
      .where(eq(aiAnalyses.leadId, leadId))
      .limit(1);

    // Return cached DB analysis to avoid unnecessary API calls
    if (existing.length > 0 && !body?.force) {
      return NextResponse.json({
        analysis: serializeAnalysis(existing[0]),
        cached: true,
      });
    }

    const leadRows = await db
      .select()
      .from(leads)
      .where(eq(leads.id, leadId))
      .limit(1);

    if (leadRows.length === 0) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const lead = leadRows[0];
    const generated = await analyzeLeadWithAI({
      id: lead.id,
      businessName: lead.businessName,
      businessCategory: lead.businessCategory,
      city: lead.city,
      phone: lead.phone,
      websiteUrl: lead.websiteUrl,
      instagramUrl: lead.instagramUrl,
      googleMapsUrl: lead.googleMapsUrl,
    });

    const now = new Date().toISOString();
    const payload = {
      websiteSummary: generated.websiteSummary,
      instagramSummary: generated.instagramSummary,
      googleProfileSummary: generated.googleProfileSummary,
      businessOverview: generated.businessOverview,
      onlinePresence: generated.onlinePresence,
      possibleImprovements: JSON.stringify(generated.possibleImprovements),
      servicesOffered: JSON.stringify(generated.servicesOffered),
      tamilScript: generated.tamilScript,
      englishScript: generated.englishScript,
      questions: JSON.stringify(generated.questions),
      objections: JSON.stringify(generated.objections),
      whatsappMessage: generated.whatsappMessage,
      sourceMode: generated.sourceMode,
      updatedAt: now,
    };

    let savedId: string;
    if (existing.length > 0) {
      savedId = existing[0].id;
      await db
        .update(aiAnalyses)
        .set(payload)
        .where(eq(aiAnalyses.id, savedId));
    } else {
      savedId = crypto.randomUUID();
      await db.insert(aiAnalyses).values({
        id: savedId,
        leadId,
        ...payload,
        createdBy: user.id,
        createdAt: now,
      });
    }

    const [savedRow] = await db
      .select()
      .from(aiAnalyses)
      .where(eq(aiAnalyses.id, savedId))
      .limit(1);

    return NextResponse.json({
      analysis: serializeAnalysis(savedRow),
      cached: false,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
