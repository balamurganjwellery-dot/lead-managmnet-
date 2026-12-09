"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
} from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { FounderBottomNav } from "@/components/mobile/bottom-nav";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface PreviewResponse {
  fileName: string;
  validCount: number;
  duplicateCount: number;
  invalidCount: number;
  validPreview: {
    rowNumber: number;
    businessName: string;
    phone: string;
    businessCategory: string;
    city: string;
    websiteUrl: string | null;
    googleMapsUrl: string | null;
  }[];
  duplicates: {
    rowNumber: number;
    businessName: string;
    phone: string;
    reason: string;
  }[];
  invalidRows: {
    rowNumber: number;
    businessName: string;
    phone: string;
    reason: string;
  }[];
}

export default function FounderUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handlePreview = async (selectedFile: File) => {
    setError(null);
    setSuccessMsg(null);
    setPreview(null);
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("mode", "preview");

      const res = await fetch("/api/leads/import", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as PreviewResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || "Failed to parse Excel file.");
        return;
      }
      setPreview(json);
    } catch {
      setError("Network error while validating Excel file.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!file) return;
    setError(null);
    setConfirming(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("mode", "confirm");

      const res = await fetch("/api/leads/import", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        insertedCount?: number;
        duplicateCount?: number;
        invalidCount?: number;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error || "Import failed.");
        return;
      }
      setSuccessMsg(
        `Imported ${json.insertedCount} leads into Cloudflare D1! (${json.duplicateCount} duplicates, ${json.invalidCount} invalid skipped)`
      );
      setPreview(null);
      setFile(null);
    } catch {
      setError("Network error during import.");
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="Excel Upload"
        subtitle="Founder Only · .xlsx / .xls / .csv"
        backHref="/founder/dashboard"
      />

      <main className="flex-1 space-y-4 px-4 pt-4 pb-safe">
        <Card className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-[#FB8500]" />
            <CardTitle className="text-sm">Upload Business Leads</CardTitle>
          </div>
          <p className="text-xs text-[#5C6B73]">
            Required column: <strong>Phone Number</strong>. Optional: Business
            Name, Category, Location, Website URL, Google Maps URL, Instagram
            URL, Facebook URL.
          </p>

          <label className="flex min-h-[96px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#264653]/25 bg-[#FEFAE0]/50 p-4 text-center hover:border-[#FB8500]">
            <Upload className="h-6 w-6 text-[#264653]" />
            <span className="text-xs font-bold text-[#1D2930]">
              {file ? file.name : "Tap to select .xlsx, .xls, or .csv file"}
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setFile(f);
                  handlePreview(f);
                }
              }}
            />
          </label>

          {loading && (
            <p className="text-center text-xs font-semibold text-[#264653]">
              Validating rows and checking duplicates in D1...
            </p>
          )}
        </Card>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <Card className="border-emerald-200 bg-emerald-50 p-4 space-y-3">
            <div className="flex items-start gap-2 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
            <Link href="/founder/assignment" className="block">
              <Button variant="primary" size="sm" className="w-full">
                Assign Imported Leads →
              </Button>
            </Link>
          </Card>
        )}

        {preview && (
          <div className="space-y-3">
            {/* Counts */}
            <div className="grid grid-cols-3 gap-2">
              <Card className="p-3 text-center">
                <p className="text-[10px] font-bold text-[#5C6B73]">Valid</p>
                <p className="text-xl font-extrabold text-emerald-700">
                  {preview.validCount}
                </p>
              </Card>
              <Card className="p-3 text-center">
                <p className="text-[10px] font-bold text-[#5C6B73]">
                  Duplicates
                </p>
                <p className="text-xl font-extrabold text-amber-600">
                  {preview.duplicateCount}
                </p>
              </Card>
              <Card className="p-3 text-center">
                <p className="text-[10px] font-bold text-[#5C6B73]">Invalid</p>
                <p className="text-xl font-extrabold text-red-600">
                  {preview.invalidCount}
                </p>
              </Card>
            </div>

            {preview.invalidRows.length > 0 && (
              <Card className="p-3.5 space-y-2 border-red-200">
                <p className="flex items-center gap-1.5 text-xs font-bold text-red-700">
                  <AlertTriangle className="h-4 w-4" />
                  Invalid Rows ({preview.invalidCount})
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs">
                  {preview.invalidRows.map((r) => (
                    <div
                      key={r.rowNumber}
                      className="rounded-lg bg-red-50 px-2.5 py-1.5 text-red-800"
                    >
                      Row {r.rowNumber}: <strong>{r.businessName}</strong> —{" "}
                      {r.reason}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {preview.duplicates.length > 0 && (
              <Card className="p-3.5 space-y-2 border-amber-200">
                <p className="text-xs font-bold text-amber-800">
                  Duplicate Rows ({preview.duplicateCount})
                </p>
                <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
                  {preview.duplicates.map((r) => (
                    <div
                      key={r.rowNumber}
                      className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-900"
                    >
                      Row {r.rowNumber}: <strong>{r.businessName}</strong> (
                      {r.phone}) — {r.reason}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {preview.validPreview.length > 0 && (
              <Card className="p-3.5 space-y-2">
                <p className="text-xs font-bold text-[#264653]">
                  Valid Preview (showing up to 25)
                </p>
                <div className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                  {preview.validPreview.map((r) => (
                    <div
                      key={r.rowNumber}
                      className="rounded-lg bg-[#FEFAE0]/70 px-2.5 py-1.5"
                    >
                      <p className="font-bold text-[#1D2930]">
                        {r.businessName}
                      </p>
                      <p className="text-[11px] text-[#5C6B73]">
                        {r.phone}
                        {r.businessCategory ? ` · ${r.businessCategory}` : ""}
                        {r.city ? ` · ${r.city}` : ""}
                      </p>
                      {(r.websiteUrl || r.googleMapsUrl) && (
                        <p className="mt-0.5 truncate text-[10px] font-semibold text-[#264653]">
                          {r.websiteUrl ? `Web: ${r.websiteUrl}` : ""}
                          {r.websiteUrl && r.googleMapsUrl ? " · " : ""}
                          {r.googleMapsUrl ? "Maps ✓" : ""}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="w-full"
              disabled={confirming || preview.validCount === 0}
              onClick={handleConfirmImport}
            >
              {confirming
                ? "Importing..."
                : `Confirm Import (${preview.validCount} Leads)`}
            </Button>
          </div>
        )}

        {/* Export Actual Database Records to Excel / CSV */}
        <ExportLeadsCard />
      </main>

      <FounderBottomNav />
    </div>
  );
}

function ExportLeadsCard() {
  const [format, setFormat] = useState<"xlsx" | "csv">("xlsx");
  const [websiteStatus, setWebsiteStatus] = useState("");
  const [presence, setPresence] = useState("");
  const [priority, setPriority] = useState("");
  const [location, setLocation] = useState("");
  const [leadStatus, setLeadStatus] = useState("");

  const exportUrl = (() => {
    const params = new URLSearchParams();
    params.set("format", format);
    if (websiteStatus) params.set("websiteStatus", websiteStatus);
    if (presence) params.set("presence", presence);
    if (priority) params.set("priority", priority);
    if (location.trim()) params.set("location", location.trim());
    if (leadStatus) params.set("leadStatus", leadStatus);
    return `/api/leads/export?${params.toString()}`;
  })();

  return (
    <Card className="p-4 space-y-3">
      <div>
        <CardTitle>Export Leads (XLSX / CSV)</CardTitle>
        <p className="mt-1 text-xs text-[#5C6B73]">
          Downloads actual database records with website analysis, priority,
          operator assignment, and call status.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value as "xlsx" | "csv")}
          className="h-10 rounded-xl border border-[#264653]/20 bg-white px-2.5"
        >
          <option value="xlsx">Excel (.xlsx)</option>
          <option value="csv">CSV (.csv)</option>
        </select>

        <input
          type="text"
          placeholder="Filter Location (e.g. Erode)"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="h-10 rounded-xl border border-[#264653]/20 bg-white px-2.5"
        />

        <select
          value={websiteStatus}
          onChange={(e) => setWebsiteStatus(e.target.value)}
          className="h-10 rounded-xl border border-[#264653]/20 bg-white px-2.5"
        >
          <option value="">All Website Statuses</option>
          <option value="NO_WEBSITE">No Website</option>
          <option value="SOCIAL_ONLY">Social Only</option>
          <option value="BROKEN_INVALID">Broken / Invalid</option>
          <option value="HAS_WEBSITE">Has Website</option>
          <option value="NEEDS_VERIFICATION">Needs Verification</option>
        </select>

        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="h-10 rounded-xl border border-[#264653]/20 bg-white px-2.5"
        >
          <option value="">All Priorities</option>
          <option value="HIGH">High Priority</option>
          <option value="MEDIUM">Medium Priority</option>
          <option value="LOW">Low Priority</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <select
          value={presence}
          onChange={(e) => setPresence(e.target.value)}
          className="h-10 rounded-xl border border-[#264653]/20 bg-white px-2.5"
        >
          <option value="">Any Online Presence</option>
          <option value="NO_ONLINE_PRESENCE">No Website &amp; No Social</option>
          <option value="NO_WEBSITE">No Website Only</option>
        </select>

        <select
          value={leadStatus}
          onChange={(e) => setLeadStatus(e.target.value)}
          className="h-10 rounded-xl border border-[#264653]/20 bg-white px-2.5"
        >
          <option value="">All Call Statuses</option>
          <option value="NEW">New / Not Called</option>
          <option value="INTERESTED">Interested</option>
          <option value="FOLLOW_UP">Follow-up</option>
          <option value="MEETING_SCHEDULED">Meeting Scheduled</option>
          <option value="CONVERTED">Converted</option>
          <option value="NOT_INTERESTED">Not Interested</option>
        </select>
      </div>

      <a
        href={exportUrl}
        className="flex h-11 w-full items-center justify-center rounded-xl bg-[#264653] text-sm font-bold text-white"
      >
        Download {format.toUpperCase()} Export
      </a>
    </Card>
  );
}
