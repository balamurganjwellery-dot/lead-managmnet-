"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Globe,
  SearchCheck,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  MapPin,
  Search,
  Pencil,
} from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { FounderBottomNav } from "@/components/mobile/bottom-nav";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VerificationBadge } from "@/components/ui/badge";
import { InstagramIcon, FacebookIcon } from "@/components/ui/social-icons";

interface ResearchLeadRow {
  id: string;
  businessName: string;
  businessCategory: string;
  city: string;
  websiteUrl: string | null;
  websiteStatus: string;
  googleMapsUrl: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  leadStatus: string;
}

type ResearchFilter = "ALL" | "WEBSITE_LIVE" | "NO_WEBSITE" | "SOCIAL_URL";

export default function FounderResearchPage() {
  const [leads, setLeads] = useState<ResearchLeadRow[]>([]);
  const [searchConfigured, setSearchConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [runningBatch, setRunningBatch] = useState(false);
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<ResearchFilter>("ALL");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Quick live URL tester
  const [testUrl, setTestUrl] = useState("");
  const [testingUrl, setTestingUrl] = useState(false);
  const [testResult, setTestResult] = useState<{
    reachable: boolean;
    statusCode?: number;
    websiteStatus: string;
    finalUrl?: string;
  } | null>(null);

  // Inline link editor per lead
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editWeb, setEditWeb] = useState("");
  const [editMaps, setEditMaps] = useState("");
  const [editIg, setEditIg] = useState("");
  const [editFb, setEditFb] = useState("");
  const [savingLinks, setSavingLinks] = useState(false);

  const loadResearch = useCallback(async () => {
    try {
      const res = await fetch("/api/leads/research", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as {
          leads: ResearchLeadRow[];
          searchProviderConfigured: boolean;
        };
        setLeads(json.leads ?? []);
        setSearchConfigured(Boolean(json.searchProviderConfigured));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/leads/research", { cache: "no-store" })
      .then((r) =>
        r.ok
          ? (r.json() as Promise<{
              leads: ResearchLeadRow[];
              searchProviderConfigured: boolean;
            }>)
          : null
      )
      .then((json) => {
        if (!active || !json) return;
        setLeads(json.leads ?? []);
        setSearchConfigured(Boolean(json.searchProviderConfigured));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleTestUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testUrl.trim()) return;
    setTestingUrl(true);
    setTestResult(null);
    setError(null);
    try {
      const res = await fetch("/api/leads/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testUrl: testUrl.trim() }),
      });
      const json = (await res.json()) as {
        check?: typeof testResult;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error || "URL check failed");
        return;
      }
      setTestResult(json.check ?? null);
    } finally {
      setTestingUrl(false);
    }
  };

  const runResearch = async (
    mode: "verify_website" | "discover_all",
    leadId?: string
  ) => {
    setError(null);
    setFeedback(null);
    if (leadId) setActiveLeadId(leadId);
    else setRunningBatch(true);

    try {
      const res = await fetch("/api/leads/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, mode }),
      });
      const json = (await res.json()) as {
        updatedCount?: number;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error || "Research failed.");
        return;
      }
      setFeedback(
        json.message
          ? `Checked ${json.updatedCount} lead(s). ${json.message}`
          : `Research updated ${json.updatedCount} lead(s) in database.`
      );
      await loadResearch();
    } catch {
      setError("Network error while running research.");
    } finally {
      setRunningBatch(false);
      setActiveLeadId(null);
    }
  };

  const openEditor = (lead: ResearchLeadRow) => {
    if (editingId === lead.id) {
      setEditingId(null);
      return;
    }
    setEditingId(lead.id);
    setEditWeb(lead.websiteUrl || "");
    setEditMaps(lead.googleMapsUrl || "");
    setEditIg(lead.instagramUrl || "");
    setEditFb(lead.facebookUrl || "");
  };

  const saveLeadLinks = async (leadId: string) => {
    setSavingLinks(true);
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          websiteUrl: editWeb,
          googleMapsUrl: editMaps,
          instagramUrl: editIg,
          facebookUrl: editFb,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        setFeedback("Links saved to database!");
        await loadResearch();
      }
    } finally {
      setSavingLinks(false);
    }
  };

  const foundCount = leads.filter((l) => l.websiteStatus === "FOUND").length;
  const noWebsiteCount = leads.filter(
    (l) => !l.websiteUrl || l.websiteStatus === "NOT_FOUND"
  ).length;
  const socialCount = leads.filter(
    (l) => Boolean(l.instagramUrl) || Boolean(l.facebookUrl)
  ).length;

  const filteredLeads = leads.filter((l) => {
    if (activeFilter === "WEBSITE_LIVE") return l.websiteStatus === "FOUND";
    if (activeFilter === "NO_WEBSITE")
      return !l.websiteUrl || l.websiteStatus === "NOT_FOUND";
    if (activeFilter === "SOCIAL_URL")
      return Boolean(l.instagramUrl) || Boolean(l.facebookUrl);
    return true;
  });

  const toggleFilter = (next: ResearchFilter) => {
    setActiveFilter((prev) => (prev === next ? "ALL" : next));
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="Website & Maps Search"
        subtitle="Google Maps, Website & Social Lookup"
        backHref="/founder/dashboard"
      />

      <main className="flex-1 space-y-4 px-4 pt-4 pb-safe">
        {/* Clickable Summary Filter Cards */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => toggleFilter("WEBSITE_LIVE")}
            className={`rounded-2xl border bg-white p-3 text-center shadow-xs transition-all active:scale-[0.98] cursor-pointer ${
              activeFilter === "WEBSITE_LIVE"
                ? "border-emerald-600 ring-2 ring-emerald-500/30"
                : "border-[#264653]/10 hover:border-emerald-500/50"
            }`}
          >
            <p className="text-[10px] font-bold text-[#5C6B73]">
              Website Live
            </p>
            <p className="text-xl font-extrabold text-emerald-700">
              {foundCount}
            </p>
          </button>

          <button
            type="button"
            onClick={() => toggleFilter("NO_WEBSITE")}
            className={`rounded-2xl border bg-white p-3 text-center shadow-xs transition-all active:scale-[0.98] cursor-pointer ${
              activeFilter === "NO_WEBSITE"
                ? "border-red-600 ring-2 ring-red-500/30"
                : "border-[#264653]/10 hover:border-red-500/50"
            }`}
          >
            <p className="text-[10px] font-bold text-[#5C6B73]">No Website</p>
            <p className="text-xl font-extrabold text-red-600">
              {noWebsiteCount}
            </p>
          </button>

          <button
            type="button"
            onClick={() => toggleFilter("SOCIAL_URL")}
            className={`rounded-2xl border bg-white p-3 text-center shadow-xs transition-all active:scale-[0.98] cursor-pointer ${
              activeFilter === "SOCIAL_URL"
                ? "border-[#FB8500] ring-2 ring-[#FB8500]/30"
                : "border-[#264653]/10 hover:border-[#FB8500]/50"
            }`}
          >
            <p className="text-[10px] font-bold text-[#5C6B73]">Social URL</p>
            <p className="text-xl font-extrabold text-[#FB8500]">
              {socialCount}
            </p>
          </button>
        </div>

        {activeFilter !== "ALL" && (
          <div className="flex items-center justify-between rounded-xl bg-[#264653] px-3 py-2 text-xs text-white">
            <span className="font-semibold">
              Showing {filteredLeads.length} lead(s) ·{" "}
              {activeFilter === "WEBSITE_LIVE"
                ? "Website Live"
                : activeFilter === "NO_WEBSITE"
                  ? "No Website"
                  : "Social URL"}
            </span>
            <button
              type="button"
              onClick={() => setActiveFilter("ALL")}
              className="font-bold text-[#FB8500] hover:underline"
            >
              Show All
            </button>
          </div>
        )}

        {/* Live Website Checker Tool */}
        <Card className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-[#264653]" />
            <CardTitle className="text-sm">Quick Website Check</CardTitle>
          </div>
          <form onSubmit={handleTestUrl} className="flex gap-2">
            <input
              type="text"
              inputMode="url"
              placeholder="e.g. zennovasolutions.com"
              value={testUrl}
              onChange={(e) => setTestUrl(e.target.value)}
              className="h-11 flex-1 rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
            />
            <Button
              type="submit"
              variant="primary"
              disabled={testingUrl || !testUrl.trim()}
            >
              {testingUrl ? "..." : "Check"}
            </Button>
          </form>

          {testResult && (
            <div className="flex items-center justify-between rounded-xl bg-[#FEFAE0] px-3 py-2 text-xs">
              <span className="font-semibold text-[#1D2930]">
                {testResult.reachable
                  ? `Live (HTTP ${testResult.statusCode ?? 200})`
                  : "Unreachable / Broken"}
              </span>
              <VerificationBadge status={testResult.websiteStatus} />
            </div>
          )}
        </Card>

        {!searchConfigured && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <strong>Manual Google &amp; Maps Search is ready below.</strong>{" "}
            To also enable 1-tap automatic discovery, add{" "}
            <code>GEMINI_API_KEY</code> or <code>SERPER_API_KEY</code> in
            Netlify Environment Variables.
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Batch Actions */}
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="primary"
            disabled={runningBatch || leads.length === 0}
            onClick={() => runResearch("verify_website")}
          >
            <RefreshCw className="h-4 w-4" />
            {runningBatch ? "Checking..." : "Verify Websites"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={runningBatch || leads.length === 0}
            onClick={() => runResearch("discover_all")}
          >
            <SearchCheck className="h-4 w-4" />
            {runningBatch ? "Searching..." : "Auto Discover"}
          </Button>
        </div>

        {/* Leads Research List */}
        {loading ? (
          <Card className="p-5 text-center text-xs text-[#5C6B73]">
            Loading leads...
          </Card>
        ) : filteredLeads.length === 0 ? (
          <Card className="p-5 text-center text-xs text-[#5C6B73]">
            {leads.length === 0
              ? "No leads yet. Upload Excel or add a manual lead first."
              : "No leads match this filter."}
          </Card>
        ) : (
          <div className="space-y-2.5">
            {filteredLeads.map((lead) => {
              const q = encodeURIComponent(
                `${lead.businessName} ${lead.city || ""}`.trim()
              );
              const googleSearchUrl = `https://www.google.com/search?q=${q}`;
              const mapsSearchUrl =
                lead.googleMapsUrl ||
                `https://www.google.com/maps/search/?api=1&query=${q}`;

              return (
                <Card key={lead.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/operator/my-leads/${lead.id}`}
                        className="block truncate text-sm font-bold text-[#1D2930]"
                      >
                        {lead.businessName}
                      </Link>
                      <p className="truncate text-[11px] text-[#5C6B73]">
                        {[lead.businessCategory, lead.city]
                          .filter(Boolean)
                          .join(" · ") || "Business"}
                      </p>
                    </div>
                    <VerificationBadge status={lead.websiteStatus} />
                  </div>

                  {lead.websiteUrl && (
                    <a
                      href={lead.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 truncate text-xs font-medium text-[#264653] hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{lead.websiteUrl}</span>
                    </a>
                  )}

                  {/* 1-Tap Search Links (Always work!) */}
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <a
                      href={googleSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-[#264653]/20 bg-white px-2.5 py-1 font-semibold text-[#264653]"
                    >
                      <Search className="h-3 w-3" />
                      <span>Search Web</span>
                    </a>

                    <a
                      href={mapsSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-[#264653]/20 bg-white px-2.5 py-1 font-semibold text-[#264653]"
                    >
                      <MapPin className="h-3 w-3 text-[#FB8500]" />
                      <span>{lead.googleMapsUrl ? "Open Maps" : "Find on Maps"}</span>
                    </a>

                    {lead.instagramUrl ? (
                      <a
                        href={lead.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#FB8500]/15 px-2.5 py-1 font-semibold text-[#c86600]"
                      >
                        <InstagramIcon className="h-3 w-3 text-[#FB8500]" />
                        <span>Open IG</span>
                      </a>
                    ) : (
                      <a
                        href={`https://www.google.com/search?q=site:instagram.com+${q}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-[#5C6B73]"
                      >
                        <InstagramIcon className="h-3 w-3" />
                        <span>Find IG</span>
                      </a>
                    )}

                    {lead.facebookUrl ? (
                      <a
                        href={lead.facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#264653]/10 px-2.5 py-1 font-semibold text-[#264653]"
                      >
                        <FacebookIcon className="h-3 w-3 text-[#264653]" />
                        <span>Open FB</span>
                      </a>
                    ) : (
                      <a
                        href={`https://www.google.com/search?q=site:facebook.com+${q}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-[#5C6B73]"
                      >
                        <FacebookIcon className="h-3 w-3" />
                        <span>Find FB</span>
                      </a>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={activeLeadId === lead.id}
                      onClick={() => runResearch("verify_website", lead.id)}
                    >
                      Verify Website
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => openEditor(lead)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {editingId === lead.id ? "Close" : "Save URLs"}
                    </Button>
                  </div>

                  {editingId === lead.id && (
                    <div className="space-y-2 rounded-xl border border-[#264653]/15 bg-[#FEFAE0]/70 p-3">
                      <input
                        type="text"
                        inputMode="url"
                        placeholder="Website URL (optional)"
                        value={editWeb}
                        onChange={(e) => setEditWeb(e.target.value)}
                        className="h-10 w-full rounded-lg border border-[#264653]/20 bg-white px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        inputMode="url"
                        placeholder="Google Maps URL (optional)"
                        value={editMaps}
                        onChange={(e) => setEditMaps(e.target.value)}
                        className="h-10 w-full rounded-lg border border-[#264653]/20 bg-white px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        inputMode="url"
                        placeholder="Instagram URL (optional)"
                        value={editIg}
                        onChange={(e) => setEditIg(e.target.value)}
                        className="h-10 w-full rounded-lg border border-[#264653]/20 bg-white px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        inputMode="url"
                        placeholder="Facebook URL (optional)"
                        value={editFb}
                        onChange={(e) => setEditFb(e.target.value)}
                        className="h-10 w-full rounded-lg border border-[#264653]/20 bg-white px-2.5 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        className="w-full"
                        disabled={savingLinks}
                        onClick={() => saveLeadLinks(lead.id)}
                      >
                        {savingLinks ? "Saving..." : "Save Links"}
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </main>

      <FounderBottomNav />
    </div>
  );
}
