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
  instagramUrl: string | null;
  facebookUrl: string | null;
  leadStatus: string;
}

export default function FounderResearchPage() {
  const [leads, setLeads] = useState<ResearchLeadRow[]>([]);
  const [searchConfigured, setSearchConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [runningBatch, setRunningBatch] = useState(false);
  const [activeLeadId, setActiveLeadId] = useState<string | null>(null);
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

  const foundCount = leads.filter((l) => l.websiteStatus === "FOUND").length;
  const noWebsiteCount = leads.filter(
    (l) => !l.websiteUrl || l.websiteStatus === "NOT_FOUND"
  ).length;
  const socialCount = leads.filter(
    (l) => Boolean(l.instagramUrl) || Boolean(l.facebookUrl)
  ).length;

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="Website & Lead Search"
        subtitle="Live HTTP Check & Social Discovery"
        backHref="/founder/dashboard"
      />

      <main className="flex-1 space-y-4 px-4 pt-4 pb-safe">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-2">
          <Card className="p-3 text-center">
            <p className="text-[10px] font-bold text-[#5C6B73]">
              Website Live
            </p>
            <p className="text-xl font-extrabold text-emerald-700">
              {foundCount}
            </p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-[10px] font-bold text-[#5C6B73]">No Website</p>
            <p className="text-xl font-extrabold text-red-600">
              {noWebsiteCount}
            </p>
          </Card>
          <Card className="p-3 text-center">
            <p className="text-[10px] font-bold text-[#5C6B73]">Social URL</p>
            <p className="text-xl font-extrabold text-[#FB8500]">
              {socialCount}
            </p>
          </Card>
        </div>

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
            <strong>Website verification is live.</strong> To enable automatic
            web &amp; Instagram/Facebook discovery for leads without URLs, add{" "}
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
            {runningBatch ? "Searching..." : "Discover Socials"}
          </Button>
        </div>

        {/* Leads Research List */}
        {loading ? (
          <Card className="p-5 text-center text-xs text-[#5C6B73]">
            Loading leads...
          </Card>
        ) : leads.length === 0 ? (
          <Card className="p-5 text-center text-xs text-[#5C6B73]">
            No leads yet. Upload Excel or add a manual lead first.
          </Card>
        ) : (
          <div className="space-y-2.5">
            {leads.map((lead) => (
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
                      {lead.businessCategory} · {lead.city}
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

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-[#1D2930]">
                    <InstagramIcon className="h-3 w-3 text-[#FB8500]" />
                    {lead.instagramUrl ? "Found (Review)" : "Not Found"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-[#1D2930]">
                    <FacebookIcon className="h-3 w-3 text-[#264653]" />
                    {lead.facebookUrl ? "Found (Review)" : "Not Found"}
                  </span>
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
                    disabled={activeLeadId === lead.id}
                    onClick={() => runResearch("discover_all", lead.id)}
                  >
                    Search Socials
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      <FounderBottomNav />
    </div>
  );
}
