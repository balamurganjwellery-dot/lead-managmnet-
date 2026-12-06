"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  RotateCcw,
  Square,
  Download,
  Plus,
} from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { FounderBottomNav } from "@/components/mobile/bottom-nav";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface CampaignRow {
  id: string;
  campaignName: string;
  category: string;
  location: string;
  state: string | null;
  targetCount: number;
  status: string;
  savedLeadsCount: number;
  createdAt: string;
  latestJob: {
    id: string;
    status: string;
    totalFound: number;
    totalProcessed: number;
    failedCount: number;
    errorMessage: string | null;
    errorLogs: string | null;
    manualMapsUrl: string | null;
  } | null;
}

export default function FounderCampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/campaigns", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as { campaigns: CampaignRow[] };
      setCampaigns(json.campaigns);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stopJob = async (jobId: string) => {
    await fetch(`/api/scraping-jobs/${jobId}/stop`, { method: "POST" });
    await load();
  };

  const retryJob = async (jobId: string) => {
    await fetch(`/api/scraping-jobs/${jobId}/retry`, { method: "POST" });
    await load();
  };

  return (
    <div className="min-h-dvh bg-[#FEFAE0] pb-24">
      <MobileHeader title="Campaigns" />

      <main className="space-y-4 px-4 py-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-[#5C6B73]">
            {campaigns.length} campaign(s)
          </p>
          <Link
            href="/founder/generate"
            className="inline-flex items-center gap-1 rounded-xl bg-[#FB8500] px-3 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New Campaign
          </Link>
        </div>

        {loading ? (
          <Card className="p-6 text-center text-xs text-[#5C6B73]">
            Loading campaigns...
          </Card>
        ) : campaigns.length === 0 ? (
          <Card className="p-6 text-center space-y-2">
            <p className="text-sm font-bold text-[#1D2930]">
              No campaigns created yet
            </p>
            <p className="text-xs text-[#5C6B73]">
              Start a real Google Maps lead generation campaign to discover
              local businesses.
            </p>
            <Link
              href="/founder/generate"
              className="inline-block rounded-xl bg-[#264653] px-4 py-2 text-xs font-bold text-white"
            >
              Generate Leads →
            </Link>
          </Card>
        ) : (
          <div className="space-y-3">
            {campaigns.map((c) => {
              const logs: string[] = c.latestJob?.errorLogs
                ? (JSON.parse(c.latestJob.errorLogs) as string[])
                : [];
              return (
                <Card key={c.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#1D2930]">
                        {c.campaignName}
                      </h3>
                      <p className="text-xs text-[#5C6B73]">
                        {c.category} • {c.location}
                        {c.state ? `, ${c.state}` : ""} • Target {c.targetCount}
                      </p>
                    </div>
                    <Badge>{c.latestJob?.status || c.status}</Badge>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#264653] font-semibold bg-[#FEFAE0] rounded-xl px-3 py-2">
                    <span>Found: {c.latestJob?.totalFound ?? 0}</span>
                    <span>Processed: {c.latestJob?.totalProcessed ?? 0}</span>
                    <span>Saved: {c.savedLeadsCount}</span>
                  </div>

                  {c.latestJob?.errorMessage && (
                    <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                      {c.latestJob.errorMessage}
                    </p>
                  )}

                  {logs.length > 0 && (
                    <details className="text-[11px] text-[#5C6B73]">
                      <summary className="cursor-pointer font-semibold">
                        Job Logs ({logs.length})
                      </summary>
                      <div className="mt-1.5 max-h-28 overflow-y-auto rounded-lg bg-[#1D2930] p-2 font-mono text-[10px] text-white space-y-0.5">
                        {logs.slice(-8).map((l, idx) => (
                          <p key={idx}>{l}</p>
                        ))}
                      </div>
                    </details>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {c.latestJob &&
                      (c.latestJob.status === "QUEUED" ||
                        c.latestJob.status === "RUNNING") && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void stopJob(c.latestJob!.id)}
                        >
                          <Square className="h-3 w-3 mr-1" />
                          Stop
                        </Button>
                      )}

                    {c.latestJob &&
                      ["FAILED", "BLOCKED", "STOPPED"].includes(
                        c.latestJob.status
                      ) && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void retryJob(c.latestJob!.id)}
                        >
                          <RotateCcw className="h-3 w-3 mr-1" />
                          Retry
                        </Button>
                      )}

                    <Link
                      href={`/founder/leads?campaignId=${c.id}`}
                      className="inline-flex items-center rounded-xl bg-[#264653] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Leads ({c.savedLeadsCount})
                    </Link>

                    <a
                      href={`/api/leads/export?campaignId=${encodeURIComponent(c.id)}&format=xlsx`}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#E6F2E8] px-3 py-1.5 text-xs font-bold text-[#264653]"
                    >
                      <Download className="h-3 w-3" />
                      XLSX
                    </a>

                    {c.latestJob?.manualMapsUrl && (
                      <a
                        href={c.latestJob.manualMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-[#264653]/20 bg-white px-3 py-1.5 text-xs font-bold text-[#264653]"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Maps
                      </a>
                    )}
                  </div>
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
