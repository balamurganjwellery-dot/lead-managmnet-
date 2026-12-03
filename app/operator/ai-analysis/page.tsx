"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, CheckCircle2, ChevronRight } from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { OperatorBottomNav } from "@/components/mobile/bottom-nav";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LeadStatusBadge } from "@/components/ui/badge";

interface AIAnalysisListItem {
  id: string;
  businessName: string;
  businessCategory: string;
  city: string;
  websiteUrl: string | null;
  instagramUrl: string | null;
  googleMapsUrl: string | null;
  leadStatus: string;
  analyzedAt: string | null;
}

export default function OperatorAIAnalysisPage() {
  const [items, setItems] = useState<AIAnalysisListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    const res = await fetch("/api/ai-analyses", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { items?: AIAnalysisListItem[] };
      setItems(json.items ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/ai-analyses", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ items?: AIAnalysisListItem[] }>) : null))
      .then((json) => {
        if (active && json) setItems(json.items ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAnalyse = async (leadId: string) => {
    setAnalyzingId(leadId);
    try {
      await fetch(`/api/leads/${leadId}/ai-analysis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await loadList();
    } finally {
      setAnalyzingId(null);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="AI Analysis"
        subtitle="Business Insights & Calling Scripts"
      />

      <main className="flex-1 space-y-3 px-4 pt-4 pb-safe">
        {loading ? (
          <Card className="p-6 text-center text-xs text-[#5C6B73]">
            Loading leads...
          </Card>
        ) : items.length === 0 ? (
          <Card className="p-6 text-center space-y-1">
            <p className="text-sm font-bold text-[#1D2930]">No leads yet</p>
            <p className="text-xs text-[#5C6B73]">
              Assigned leads will appear here for AI analysis.
            </p>
          </Card>
        ) : (
          items.map((item) => (
            <Card key={item.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/operator/my-leads/${item.id}?tab=ai`}
                    className="block truncate text-base font-bold text-[#1D2930]"
                  >
                    {item.businessName}
                  </Link>
                  <p className="truncate text-xs text-[#5C6B73]">
                    {item.businessCategory || "Business"}
                    {item.city ? ` · ${item.city}` : ""}
                  </p>
                </div>
                <LeadStatusBadge status={item.leadStatus} />
              </div>

              <div className="flex items-center gap-2">
                {item.analyzedAt ? (
                  <Link
                    href={`/operator/my-leads/${item.id}?tab=ai`}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>View AI Analysis &amp; Scripts</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    disabled={analyzingId === item.id}
                    onClick={() => handleAnalyse(item.id)}
                  >
                    <Sparkles className="h-4 w-4" />
                    {analyzingId === item.id
                      ? "Analysing..."
                      : "Analyse with AI"}
                  </Button>
                )}
              </div>
            </Card>
          ))
        )}
      </main>

      <OperatorBottomNav />
    </div>
  );
}
