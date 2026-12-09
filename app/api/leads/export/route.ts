import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import * as XLSX from "xlsx";
import { getDb } from "@/lib/db";
import { leadAssignments, leads, users } from "@/lib/db/schema";
import { requireFounder } from "@/lib/auth/guards";

export async function GET(req: NextRequest) {
  const auth = await requireFounder();
  if ("error" in auth && auth.error) return auth.error as NextResponse;

  const sp = req.nextUrl.searchParams;
  const format = sp.get("format") === "csv" ? "csv" : "xlsx";
  const campaignId = sp.get("campaignId") || "";
  const location = (sp.get("location") || "").trim().toLowerCase();
  const websiteStatus = sp.get("websiteStatus") || "";
  const priority = sp.get("priority") || "";
  const assignedOperatorId = sp.get("assignedOperatorId") || "";
  const leadStatus = sp.get("leadStatus") || "";
  const presence = sp.get("presence") || "";

  const db = await getDb();
  const [allLeads, assignments, allUsers] = await Promise.all([
    db.select().from(leads).orderBy(desc(leads.createdAt)),
    db
      .select()
      .from(leadAssignments)
      .where(eq(leadAssignments.isActive, true)),
    db.select({ id: users.id, name: users.name }).from(users),
  ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u.name]));
  const assignMap = new Map<string, { id: string; name: string }>();
  for (const a of assignments) {
    assignMap.set(a.leadId, {
      id: a.operatorId,
      name: userMap.get(a.operatorId) || "Operator",
    });
  }

  const filtered = allLeads.filter((l) => {
    if (campaignId && l.campaignId !== campaignId) return false;
    if (location && l.city.toLowerCase() !== location) return false;
    if (websiteStatus && l.websiteStatus !== websiteStatus) return false;
    if (priority && l.priority !== priority) return false;
    if (leadStatus && l.leadStatus !== leadStatus) return false;
    if (
      presence === "NO_ONLINE_PRESENCE" &&
      (l.websiteUrl || l.instagramUrl || l.facebookUrl)
    ) {
      return false;
    }
    if (presence === "NO_WEBSITE" && l.websiteUrl) return false;
    if (assignedOperatorId) {
      const assigned = assignMap.get(l.id);
      if (!assigned || assigned.id !== assignedOperatorId) return false;
    }
    return true;
  });

  const rows = filtered.map((l) => ({
    "Business Name": l.businessName,
    Category: l.businessCategory,
    Phone: l.phone,
    City: l.city,
    State: l.state || "",
    Address: l.address || "",
    "Google Maps URL": l.googleMapsUrl || "",
    Rating: l.rating || "",
    "Review Count": l.reviewCount ?? "",
    "Website URL": l.websiteUrl || "",
    "Website Status": l.websiteStatus,
    "HTTP Status": l.websiteHttpStatus ?? "",
    "Website Title": l.websiteTitle || "",
    "Instagram URL": l.instagramUrl || "",
    "Facebook URL": l.facebookUrl || "",
    "Lead Priority": l.priority,
    "Opportunity Reason": l.opportunityReason || "",
    "Suggested First Call Message": l.suggestedMessage || "",
    "Call Status": l.leadStatus,
    "Assigned Operator": assignMap.get(l.id)?.name || "Unassigned",
    "Source URL": l.sourceUrl || "",
    "Collected At": l.createdAt,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "ZNS Leads");

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "csv") {
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="zns-leads-${stamp}.csv"`,
      },
    });
  }

  const buf = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="zns-leads-${stamp}.xlsx"`,
    },
  });
}
