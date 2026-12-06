"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, Terminal, ShieldCheck } from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { FounderBottomNav } from "@/components/mobile/bottom-nav";
import { Card, CardTitle } from "@/components/ui/card";

export default function FounderSettingsPage() {
  const [workerConnected, setWorkerConnected] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/campaigns", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { workerConnected?: boolean } | null) => {
        if (d && typeof d.workerConnected === "boolean") {
          setWorkerConnected(d.workerConnected);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-dvh bg-[#FEFAE0] pb-24">
      <MobileHeader title="Settings & Limits" />

      <main className="space-y-4 px-4 py-4">
        <Card className="p-4 space-y-2.5">
          <CardTitle>Local Scraper Connection</CardTitle>
          {workerConnected ? (
            <div className="flex items-center gap-2 rounded-xl bg-[#E6F2E8] p-3 text-xs font-bold text-[#264653]">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              <span>Local Scraper Worker is ONLINE</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-800">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              <span>Local Scraper Not Connected</span>
            </div>
          )}

          <div className="rounded-xl bg-[#264653] p-3 text-[11px] font-mono text-[#FEFAE0] space-y-1">
            <div className="flex items-center gap-1.5 text-[#FB8500] font-bold">
              <Terminal className="h-3.5 w-3.5" />
              <span>Start Local Scraper on Windows PC</span>
            </div>
            <p>cd &quot;d:\Leads gnration app\local-scraper&quot;</p>
            <p>copy .env.example .env</p>
            <p>npm install</p>
            <p>npx playwright install chromium</p>
            <p>npm start</p>
          </div>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#264653]" />
            <CardTitle>Zero-Cost Architecture &amp; Free-Tier Limits</CardTitle>
          </div>
          <ul className="list-disc pl-5 text-xs text-[#5C6B73] space-y-1.5">
            <li>
              <strong>₹0 Software Cost:</strong> Uses open-source Playwright,
              SheetJS (`xlsx`), Drizzle ORM, and rule-based website analysis.
            </li>
            <li>
              <strong>No Compulsory Paid APIs:</strong> Paid Apify, Google Maps
              Places API, and paid AI APIs are not required.
            </li>
            <li>
              <strong>Google Maps Respectful Scraping:</strong> Max 200 leads
              per campaign. Stops safely if a CAPTCHA/rate limit appears and
              provides a Manual Google Maps verification link.
            </li>
            <li>
              <strong>Free Hosting / DB Limits:</strong> Subject to Vercel Hobby
              / Cloudflare Workers &amp; Neon / D1 free-tier row &amp; request
              quotas.
            </li>
          </ul>
        </Card>
      </main>

      <FounderBottomNav />
    </div>
  );
}
