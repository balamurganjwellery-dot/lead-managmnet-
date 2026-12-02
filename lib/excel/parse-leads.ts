import * as XLSX from "xlsx";

export interface ParsedLeadRow {
  rowNumber: number;
  businessName: string;
  phone: string;
  normalizedPhone: string;
  businessCategory: string;
  city: string;
  ownerName: string | null;
  address: string | null;
  websiteUrl: string | null;
  googleMapsUrl: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
}

export interface InvalidLeadRow {
  rowNumber: number;
  businessName: string;
  phone: string;
  reason: string;
}

export interface DuplicateLeadRow {
  rowNumber: number;
  businessName: string;
  phone: string;
  reason: string;
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  // Strip leading 91 or 0 for Indian 10-digit normalization when >= 11 digits
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

function pickField(
  row: Record<string, unknown>,
  candidates: string[]
): string {
  const keys = Object.keys(row);
  for (const candidate of candidates) {
    const match = keys.find(
      (k) => k.trim().toLowerCase() === candidate.toLowerCase()
    );
    if (match !== undefined && row[match] !== undefined && row[match] !== null) {
      return String(row[match]).trim();
    }
  }
  return "";
}

export function parseExcelBuffer(
  buffer: ArrayBuffer,
  existingPhones: Set<string>
): {
  validRows: ParsedLeadRow[];
  duplicateRows: DuplicateLeadRow[];
  invalidRows: InvalidLeadRow[];
  missingRequiredColumns: string[];
} {
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) {
    return {
      validRows: [],
      duplicateRows: [],
      invalidRows: [],
      missingRequiredColumns: ["Workbook has no sheets"],
    };
  }

  const sheet = workbook.Sheets[firstSheet];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });

  if (rawRows.length === 0) {
    return {
      validRows: [],
      duplicateRows: [],
      invalidRows: [],
      missingRequiredColumns: ["No data rows found in sheet"],
    };
  }

  const headers = Object.keys(rawRows[0]).map((h) => h.trim().toLowerCase());
  const missingRequiredColumns: string[] = [];
  if (
    !headers.some((h) =>
      ["business name", "business_name", "name"].includes(h)
    )
  ) {
    missingRequiredColumns.push("Business Name");
  }
  if (
    !headers.some((h) =>
      ["phone number", "phone", "mobile", "contact"].includes(h)
    )
  ) {
    missingRequiredColumns.push("Phone Number");
  }
  if (
    !headers.some((h) =>
      ["category", "business category", "business_category"].includes(h)
    )
  ) {
    missingRequiredColumns.push("Category");
  }
  if (
    !headers.some((h) =>
      ["location", "city", "area"].includes(h)
    )
  ) {
    missingRequiredColumns.push("Location");
  }

  if (missingRequiredColumns.length > 0) {
    return {
      validRows: [],
      duplicateRows: [],
      invalidRows: [],
      missingRequiredColumns,
    };
  }

  const validRows: ParsedLeadRow[] = [];
  const duplicateRows: DuplicateLeadRow[] = [];
  const invalidRows: InvalidLeadRow[] = [];
  const seenInFile = new Set<string>();

  rawRows.forEach((raw, index) => {
    const rowNumber = index + 2; // 1-indexed header + 1
    const businessName = pickField(raw, [
      "Business Name",
      "business_name",
      "Name",
    ]);
    const phone = pickField(raw, [
      "Phone Number",
      "Phone",
      "Mobile",
      "Contact",
    ]);
    const businessCategory = pickField(raw, [
      "Category",
      "Business Category",
      "business_category",
    ]);
    const city = pickField(raw, ["Location", "City", "Area"]);
    const ownerName = pickField(raw, ["Owner Name", "owner_name"]) || null;
    const address = pickField(raw, ["Address", "address"]) || null;
    const websiteUrl =
      pickField(raw, ["Website URL", "Website", "website_url"]) || null;
    const googleMapsUrl =
      pickField(raw, ["Google Maps URL", "Maps URL", "google_maps_url"]) ||
      null;
    const instagramUrl =
      pickField(raw, ["Instagram URL", "Instagram", "instagram_url"]) || null;
    const facebookUrl =
      pickField(raw, ["Facebook URL", "Facebook", "facebook_url"]) || null;

    if (!businessName) {
      invalidRows.push({
        rowNumber,
        businessName: "(empty)",
        phone,
        reason: "Missing Business Name",
      });
      return;
    }

    const normalized = normalizePhone(phone);
    if (normalized.length < 7 || normalized.length > 15) {
      invalidRows.push({
        rowNumber,
        businessName,
        phone,
        reason: "Invalid phone number",
      });
      return;
    }

    if (!businessCategory) {
      invalidRows.push({
        rowNumber,
        businessName,
        phone,
        reason: "Missing Category",
      });
      return;
    }

    if (!city) {
      invalidRows.push({
        rowNumber,
        businessName,
        phone,
        reason: "Missing Location/City",
      });
      return;
    }

    if (existingPhones.has(normalized)) {
      duplicateRows.push({
        rowNumber,
        businessName,
        phone,
        reason: "Phone already exists in database",
      });
      return;
    }

    if (seenInFile.has(normalized)) {
      duplicateRows.push({
        rowNumber,
        businessName,
        phone,
        reason: "Duplicate phone inside uploaded file",
      });
      return;
    }

    seenInFile.add(normalized);
    validRows.push({
      rowNumber,
      businessName,
      phone,
      normalizedPhone: normalized,
      businessCategory,
      city,
      ownerName,
      address,
      websiteUrl,
      googleMapsUrl,
      instagramUrl,
      facebookUrl,
    });
  });

  return {
    validRows,
    duplicateRows,
    invalidRows,
    missingRequiredColumns: [],
  };
}
