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

function normalizeOptionalUrl(raw: string): string | null {
  const val = raw.trim();
  if (!val) return null;
  const lower = val.toLowerCase();
  if (["na", "n/a", "none", "no", "-", "nil", "null"].includes(lower)) {
    return null;
  }
  if (/^https?:\/\//i.test(val)) return val;
  if (val.includes(".") && !val.includes(" ")) {
    return `https://${val}`;
  }
  return val;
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
    const websiteUrl = normalizeOptionalUrl(
      pickField(raw, [
        "Website URL",
        "Website",
        "Website Link",
        "Business Website",
        "Web",
        "Site",
        "URL",
        "website_url",
      ])
    );
    const googleMapsUrl = normalizeOptionalUrl(
      pickField(raw, [
        "Google Maps URL",
        "Google Maps",
        "Google Map",
        "Google Maps Link",
        "Google Map Link",
        "Maps URL",
        "Map URL",
        "Map Link",
        "Maps",
        "GMB",
        "GMB URL",
        "Location Link",
        "google_maps_url",
      ])
    );
    const instagramUrl = normalizeOptionalUrl(
      pickField(raw, [
        "Instagram URL",
        "Instagram",
        "Instagram Link",
        "IG",
        "IG URL",
        "instagram_url",
      ])
    );
    const facebookUrl = normalizeOptionalUrl(
      pickField(raw, [
        "Facebook URL",
        "Facebook",
        "Facebook Link",
        "FB",
        "FB URL",
        "facebook_url",
      ])
    );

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
