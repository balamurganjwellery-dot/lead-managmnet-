"use client";

import React from "react";
import Link from "next/link";
import { Construction } from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { FounderBottomNav } from "@/components/mobile/bottom-nav";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface FounderPhasePlaceholderProps {
  title: string;
  phaseLabel: string;
  description: string;
  plannedFeatures: string[];
}

export function FounderPhasePlaceholder({
  title,
  phaseLabel,
  description,
  plannedFeatures,
}: FounderPhasePlaceholderProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title={title}
        subtitle="Zen Nova Solutions · Founder"
        backHref="/founder/dashboard"
      />

      <main className="flex-1 space-y-4 px-4 pt-5 pb-safe">
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FB8500]/15 text-[#FB8500]">
              <Construction className="h-6 w-6" />
            </div>
            <div>
              <span className="inline-block rounded-full bg-[#264653] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                {phaseLabel}
              </span>
              <h2 className="mt-1 text-base font-bold text-[#1D2930]">
                {title}
              </h2>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#5C6B73]">
            {description}
          </p>

          <div className="rounded-xl bg-[#FEFAE0] p-3.5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#264653]">
              Scheduled Capabilities
            </p>
            <ul className="space-y-1.5 text-xs text-[#1D2930]">
              {plannedFeatures.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FB8500]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link href="/founder/dashboard" className="block">
            <Button variant="primary" className="w-full">
              Back to Founder Dashboard
            </Button>
          </Link>
        </Card>
      </main>

      <FounderBottomNav />
    </div>
  );
}
