import { NextRequest, NextResponse } from "next/server";
import { leads } from "@/lib/db/schema";
import { apiErrorResponse, requireFounder } from "@/lib/auth/guards";
import { normalizePhone, parseExcelBuffer } from "@/lib/excel/parse-leads";

export async function POST(req: NextRequest) {
  try {
    const { db, user } = await requireFounder();
    const formData = await req.formData();
    const file = formData.get("file");
    const mode = String(formData.get("mode") || "preview");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach an .xlsx or .xls file." },
        { status: 400 }
      );
    }

    const fileName = file.name.toLowerCase();
    if (
      !fileName.endsWith(".xlsx") &&
      !fileName.endsWith(".xls") &&
      !fileName.endsWith(".csv")
    ) {
      return NextResponse.json(
        { error: "Only .xlsx, .xls, or .csv files are supported." },
        { status: 400 }
      );
    }

    const existing = await db.select({ phone: leads.phone }).from(leads);
    const existingPhones = new Set(existing.map((r) => normalizePhone(r.phone)));

    const buffer = await file.arrayBuffer();
    const result = parseExcelBuffer(buffer, existingPhones);

    if (result.missingRequiredColumns.length > 0) {
      return NextResponse.json(
        {
          error: `Missing required column(s): ${result.missingRequiredColumns.join(", ")}`,
          missingRequiredColumns: result.missingRequiredColumns,
        },
        { status: 400 }
      );
    }

    if (mode === "preview") {
      return NextResponse.json({
        fileName: file.name,
        validCount: result.validRows.length,
        duplicateCount: result.duplicateRows.length,
        invalidCount: result.invalidRows.length,
        validPreview: result.validRows.slice(0, 25),
        duplicates: result.duplicateRows.slice(0, 25),
        invalidRows: result.invalidRows.slice(0, 25),
      });
    }

    // Confirm import
    if (result.validRows.length === 0) {
      return NextResponse.json(
        {
          error: "No valid non-duplicate rows to import.",
          duplicateCount: result.duplicateRows.length,
          invalidCount: result.invalidRows.length,
        },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    // Cloudflare D1 allows max 100 bound parameters per SQL statement.
    // leads has 19 columns -> max 4 rows per insert (76 params), batched atomically.
    const CHUNK_SIZE = 4;
    const statements = [];
    for (let i = 0; i < result.validRows.length; i += CHUNK_SIZE) {
      const chunk = result.validRows.slice(i, i + CHUNK_SIZE);
      statements.push(
        db.insert(leads).values(
          chunk.map((row) => ({
            id: crypto.randomUUID(),
            businessName: row.businessName,
            businessCategory: row.businessCategory,
            ownerName: row.ownerName,
            phone: row.phone,
            alternatePhone: null,
            city: row.city,
            address: row.address,
            googleMapsUrl: row.googleMapsUrl,
            websiteUrl: row.websiteUrl,
            websiteStatus: row.websiteUrl ? "FOUND" : "NOT_FOUND",
            instagramUrl: row.instagramUrl,
            facebookUrl: row.facebookUrl,
            leadStatus: "NEW" as const,
            priority: "MEDIUM",
            notes: null,
            createdBy: user.id,
            createdAt: now,
            updatedAt: now,
          }))
        )
      );
    }

    if (statements.length > 0) {
      await db.batch(
        statements as [(typeof statements)[0], ...(typeof statements)]
      );
    }

    return NextResponse.json({
      ok: true,
      insertedCount: result.validRows.length,
      duplicateCount: result.duplicateRows.length,
      invalidCount: result.invalidRows.length,
    });
  } catch (err) {
    return apiErrorResponse(err);
  }
}
