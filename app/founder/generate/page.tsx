"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Rocket,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Square,
  RotateCcw,
  Terminal,
  RefreshCw,
} from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { FounderBottomNav } from "@/components/mobile/bottom-nav";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface JobSummary {
  id: string;
  campaignId: string;
  status: string;
  totalFound: number;
  totalProcessed: number;
  failedCount: number;
  errorMessage: string | null;
  errorLogs: string | null;
  manualMapsUrl: string | null;
  startedAt: string | null;
  completedAt: string | null;
}

interface CampaignItem {
  id: string;
  campaignName: string;
  category: string;
  location: string;
  state: string | null;
  keywords: string | null;
  websiteFilter?: string;
  targetCount: number;
  status: string;
  savedLeadsCount: number;
  createdAt: string;
  latestJob: JobSummary | null;
}

export default function FounderGeneratePage() {
  const [campaignName, setCampaignName] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [state, setState] = useState("");
  const [targetCount, setTargetCount] = useState(50);
  const [websiteFilter, setWebsiteFilter] = useState<
    "ALL" | "NO_WEBSITE" | "NO_WEBSITE_NO_SOCIAL" | "HAS_WEBSITE"
  >("ALL");
  const [keywords, setKeywords] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [workerConnected, setWorkerConnected] = useState<boolean | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);

  const loadCampaigns = useCallback(async () => {
    try {
      const res = await fetch("/api/campaigns", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        workerConnected: boolean;
        campaigns: CampaignItem[];
      };
      setWorkerConnected(json.workerConnected);
      setCampaigns(json.campaigns);
    } catch {
      // ignore transient poll failure
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/campaigns", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          json: {
            workerConnected: boolean;
            campaigns: CampaignItem[];
          } | null
        ) => {
          if (active && json) {
            setWorkerConnected(json.workerConnected);
            setCampaigns(json.campaigns);
          }
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const hasActive = campaigns.some(
      (c) => c.status === "QUEUED" || c.status === "RUNNING"
    );
    if (!hasActive) return;
    const timer = setInterval(() => {
      void loadCampaigns();
    }, 3000);
    return () => clearInterval(timer);
  }, [campaigns, loadCampaigns]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignName,
          category,
          location,
          state,
          targetCount,
          websiteFilter,
          keywords,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Could not create campaign.");
        return;
      }
      setCampaignName("");
      setKeywords("");
      await loadCampaigns();
    } catch {
      setError("Network error while starting campaign.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStopJob = async (jobId: string) => {
    await fetch(`/api/scraping-jobs/${jobId}/stop`, { method: "POST" });
    await loadCampaigns();
  };

  const handleRetryJob = async (jobId: string) => {
    await fetch(`/api/scraping-jobs/${jobId}/retry`, { method: "POST" });
    await loadCampaigns();
  };

  const activeCampaign = campaigns[0];

  return (
    <div className="min-h-dvh bg-[#FEFAE0] pb-24">
      <MobileHeader title="Generate Leads" />

      <main className="space-y-4 px-4 py-4">
        {/* Local Scraper Status Banner */}
        {workerConnected === false && (
          <Card className="border-amber-300 bg-amber-50 p-4 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-extrabold text-amber-900">
                  Local Scraper Not Connected
                </p>
                <p className="text-xs text-amber-800">
                  Start the zero-cost Playwright scraper on your Windows PC so
                  queued Google Maps jobs run automatically:
                </p>
              </div>
            </div>
            <div className="rounded-xl bg-[#264653] p-3 text-[11px] font-mono text-[#FEFAE0] space-y-1">
              <div className="flex items-center gap-1.5 text-[#FB8500] font-bold">
                <Terminal className="h-3.5 w-3.5" />
                <span>Windows PowerShell</span>
              </div>
              <p>cd &quot;d:\Leads gnration app\local-scraper&quot;</p>
              <p>npm install &amp;&amp; npx playwright install chromium</p>
              <p>npm start</p>
            </div>
            <div className="flex items-center justify-between pt-1">
              <Link
                href="/founder/settings"
                className="text-xs font-bold text-[#264653] underline"
              >
                Full Setup Instructions →
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadCampaigns()}
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                Re-check
              </Button>
            </div>
          </Card>
        )}

        {workerConnected === true && (
          <div className="flex items-center justify-between rounded-2xl bg-[#E6F2E8] px-4 py-2.5 text-xs font-bold text-[#264653]">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              Local Playwright Scraper Connected
            </span>
            <Badge className="bg-emerald-600 text-white">ONLINE</Badge>
          </div>
        )}

        {/* Campaign Form */}
        <Card className="p-4 space-y-3.5">
          <div>
            <CardTitle>New Lead Generation Campaign</CardTitle>
            <p className="mt-1 text-xs text-[#5C6B73]">
              Discovers real public businesses on Google Maps &amp; analyses
              their websites at ₹0 recurring cost.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1D2930]">
                Campaign Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Erode Dental Leads"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1D2930]">
                  Business Category
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dental Clinic"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1D2930]">
                  Location / City
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Erode"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1D2930]">
                  State
                </label>
                <input
                  type="text"
                  placeholder="e.g. Tamil Nadu"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1D2930]">
                  Target Leads (1–200)
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  required
                  value={targetCount}
                  onChange={(e) => setTargetCount(Number(e.target.value))}
                  className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#1D2930]">
                Website Preference (Website Irukka / Illaya)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: "ALL", label: "All Leads (Both)" },
                  { value: "NO_WEBSITE", label: "No Website (Illai)" },
                  {
                    value: "NO_WEBSITE_NO_SOCIAL",
                    label: "No Website & No Social",
                  },
                  { value: "HAS_WEBSITE", label: "Has Website (Irukku)" },
                ].map((opt) => {
                  const selected = websiteFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setWebsiteFilter(
                          opt.value as
                            | "ALL"
                            | "NO_WEBSITE"
                            | "NO_WEBSITE_NO_SOCIAL"
                            | "HAS_WEBSITE"
                        )
                      }
                      className={`h-10 rounded-xl border px-2.5 text-xs font-bold transition-all ${
                        selected
                          ? "border-[#264653] bg-[#264653] text-white shadow-xs"
                          : "border-[#264653]/20 bg-white text-[#1D2930] hover:border-[#FB8500]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1D2930]">
                Optional Search Keywords
              </label>
              <input
                type="text"
                placeholder="e.g. implant orthodontist"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
              />
            </div>

            <Button
              type="submit"
              variant="secondary"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              <Rocket className="h-4 w-4 mr-2" />
              {submitting ? "Starting Campaign..." : "GENERATE LEADS"}
            </Button>
          </form>
        </Card>

        {/* Latest Job Live Progress */}
        {activeCampaign && (
          <Card className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#5C6B73]">
                  Latest Campaign
                </p>
                <h3 className="text-sm font-extrabold text-[#1D2930]">
                  {activeCampaign.campaignName}
                </h3>
                <p className="text-xs text-[#5C6B73]">
                  {activeCampaign.category} • {activeCampaign.location}
                  {activeCampaign.state ? `, ${activeCampaign.state}` : ""}
                </p>
              </div>
              <Badge
                className={
                  activeCampaign.status === "COMPLETED"
                    ? "bg-emerald-100 text-emerald-800"
                    : activeCampaign.status === "RUNNING"
                    ? "bg-blue-100 text-blue-800"
                    : activeCampaign.status === "BLOCKED" ||
                      activeCampaign.status === "FAILED"
                    ? "bg-red-100 text-red-800"
                    : "bg-amber-100 text-amber-800"
                }
              >
                {activeCampaign.latestJob?.status || activeCampaign.status}
              </Badge>
            </div>

            {activeCampaign.latestJob && (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[#FEFAE0] p-2">
                    <p className="text-base font-extrabold text-[#264653]">
                      {activeCampaign.latestJob.totalFound}
                    </p>
                    <p className="text-[10px] text-[#5C6B73]">Found</p>
                  </div>
                  <div className="rounded-xl bg-[#FEFAE0] p-2">
                    <p className="text-base font-extrabold text-[#264653]">
                      {activeCampaign.latestJob.totalProcessed}
                    </p>
                    <p className="text-[10px] text-[#5C6B73]">Processed</p>
                  </div>
                  <div className="rounded-xl bg-[#E6F2E8] p-2">
                    <p className="text-base font-extrabold text-emerald-700">
                      {activeCampaign.savedLeadsCount}
                    </p>
                    <p className="text-[10px] text-[#5C6B73]">Saved</p>
                  </div>
                </div>

                {activeCampaign.latestJob.errorMessage && (
                  <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">
                    {activeCampaign.latestJob.errorMessage}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {(activeCampaign.latestJob.status === "QUEUED" ||
                    activeCampaign.latestJob.status === "RUNNING") && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void handleStopJob(activeCampaign.latestJob!.id)
                      }
                    >
                      <Square className="h-3.5 w-3.5 mr-1" />
                      Stop Job
                    </Button>
                  )}

                  {(activeCampaign.latestJob.status === "FAILED" ||
                    activeCampaign.latestJob.status === "BLOCKED" ||
                    activeCampaign.latestJob.status === "STOPPED") && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void handleRetryJob(activeCampaign.latestJob!.id)
                      }
                    >
                      <RotateCcw className="h-3.5 w-3.5 mr-1" />
                      Retry
                    </Button>
                  )}

                  {activeCampaign.latestJob.manualMapsUrl && (
                    <a
                      href={activeCampaign.latestJob.manualMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-[#264653]/20 bg-white px-3 py-1.5 text-xs font-bold text-[#264653]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Manual Google Maps Link
                    </a>
                  )}

                  <Link
                    href={`/founder/leads?campaignId=${activeCampaign.id}`}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#264653] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    View Saved Leads ({activeCampaign.savedLeadsCount})
                  </Link>
                </div>
              </>
            )}
          </Card>
        )}
      </main>

      <FounderBottomNav />
    </div>
  );
}
