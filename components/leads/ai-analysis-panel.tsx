"use client";

import React, { useState } from "react";
import {
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  MessageCircle,
  Globe,
  MapPin,
} from "lucide-react";
import { InstagramIcon } from "@/components/ui/social-icons";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export interface AIAnalysisDTO {
  id: string;
  leadId: string;
  websiteSummary: string;
  instagramSummary: string;
  googleProfileSummary: string;
  businessOverview: string;
  onlinePresence: string;
  possibleImprovements: string[];
  servicesOffered: string[];
  tamilScript: string;
  englishScript: string;
  questions: string[];
  objections: { objection: string; answer: string }[];
  whatsappMessage: string;
  sourceMode: string;
  updatedAt: string;
}

interface AIAnalysisPanelProps {
  analysis: AIAnalysisDTO | null;
  analyzing: boolean;
  phone: string;
  onRunAnalysis: (force?: boolean) => void;
}

export function AIAnalysisPanel({
  analysis,
  analyzing,
  phone,
  onRunAnalysis,
}: AIAnalysisPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  if (!analysis) {
    return (
      <Card className="p-5 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FB8500]/15 text-[#FB8500]">
          <Sparkles className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <CardTitle>AI Business Analysis &amp; Calling Tips</CardTitle>
          <p className="text-xs leading-relaxed text-[#5C6B73]">
            Analyse real available Website, Instagram, and Google Business
            Profile details and generate Tamil/Tanglish &amp; English calling
            scripts. Saved to database to avoid repeat API calls.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="w-full"
          disabled={analyzing}
          onClick={() => onRunAnalysis(false)}
        >
          <Sparkles className="h-4 w-4" />
          {analyzing ? "Analysing Business..." : "Analyse with AI"}
        </Button>
      </Card>
    );
  }

  const digits = phone.replace(/\D/g, "");
  const waPhone = digits.length === 10 ? `91${digits}` : digits;
  const waHref = `https://wa.me/${waPhone}?text=${encodeURIComponent(
    analysis.whatsappMessage
  )}`;

  return (
    <div className="space-y-3">
      {/* Header & Refresh */}
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#264653]">
          Saved AI Analysis
        </span>
        <button
          type="button"
          disabled={analyzing}
          onClick={() => onRunAnalysis(true)}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#FB8500] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${analyzing ? "animate-spin" : ""}`}
          />
          <span>{analyzing ? "Updating..." : "Re-analyse"}</span>
        </button>
      </div>

      {/* Real Public Presence Checked */}
      <Card className="p-4 space-y-2.5">
        <CardTitle className="text-sm">Public Profiles Checked</CardTitle>
        <div className="space-y-2 text-xs">
          <div className="flex items-start gap-2 rounded-xl bg-[#FEFAE0]/70 p-2.5">
            <Globe className="h-4 w-4 shrink-0 text-[#264653] mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold text-[#264653]">Website</p>
              <p className="break-words text-[#1D2930]">
                {analysis.websiteSummary}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-xl bg-[#FEFAE0]/70 p-2.5">
            <InstagramIcon className="h-4 w-4 shrink-0 text-[#FB8500] mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold text-[#264653]">Instagram Profile</p>
              <p className="break-all text-[#1D2930]">
                {analysis.instagramSummary}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-xl bg-[#FEFAE0]/70 p-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-[#FB8500] mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold text-[#264653]">
                Google Business Profile
              </p>
              <p className="break-all text-[#1D2930]">
                {analysis.googleProfileSummary}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Business Analysis */}
      <Card className="p-4 space-y-3">
        <CardTitle className="text-sm">Business Analysis</CardTitle>
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase text-[#5C6B73]">
            Business Overview
          </p>
          <p className="text-xs leading-relaxed text-[#1D2930]">
            {analysis.businessOverview}
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase text-[#5C6B73]">
            Online Presence
          </p>
          <p className="text-xs leading-relaxed text-[#1D2930]">
            {analysis.onlinePresence}
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase text-[#5C6B73]">
            Possible Improvements
          </p>
          <ul className="space-y-1 text-xs text-[#1D2930]">
            {analysis.possibleImprovements.map((imp) => (
              <li key={imp} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FB8500]" />
                <span>{imp}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase text-[#5C6B73]">
            Services ZNS Can Offer
          </p>
          <div className="flex flex-wrap gap-1.5">
            {analysis.servicesOffered.map((srv) => (
              <span
                key={srv}
                className="rounded-full bg-[#264653]/10 px-2.5 py-1 text-[11px] font-semibold text-[#264653]"
              >
                {srv}
              </span>
            ))}
          </div>
        </div>
      </Card>

      {/* Tamil / Tanglish Script */}
      <Card className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Tamil / Tanglish Script</CardTitle>
          <button
            type="button"
            onClick={() => copyText("tamil", analysis.tamilScript)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#FB8500]"
          >
            {copiedKey === "tamil" ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedKey === "tamil" ? "Copied" : "Copy"}</span>
          </button>
        </div>
        <p className="rounded-xl bg-[#FEFAE0] p-3 text-xs leading-relaxed text-[#1D2930]">
          {analysis.tamilScript}
        </p>
      </Card>

      {/* English Script */}
      <Card className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">English Calling Script</CardTitle>
          <button
            type="button"
            onClick={() => copyText("english", analysis.englishScript)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#FB8500]"
          >
            {copiedKey === "english" ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedKey === "english" ? "Copied" : "Copy"}</span>
          </button>
        </div>
        <p className="rounded-xl bg-[#FEFAE0] p-3 text-xs leading-relaxed text-[#1D2930]">
          {analysis.englishScript}
        </p>
      </Card>

      {/* 3 Questions */}
      <Card className="p-4 space-y-2">
        <CardTitle className="text-sm">
          3 Questions to Ask the Owner
        </CardTitle>
        <ol className="space-y-1.5 text-xs text-[#1D2930] list-decimal pl-4">
          {analysis.questions.map((q) => (
            <li key={q} className="leading-relaxed">
              {q}
            </li>
          ))}
        </ol>
      </Card>

      {/* Objections & Answers */}
      <Card className="p-4 space-y-2.5">
        <CardTitle className="text-sm">
          Possible Objections &amp; Answers
        </CardTitle>
        <div className="space-y-2">
          {analysis.objections.map((obj) => (
            <div
              key={obj.objection}
              className="rounded-xl border border-[#264653]/10 bg-[#FEFAE0]/60 p-3 space-y-1 text-xs"
            >
              <p className="font-bold text-[#264653]">
                &ldquo;{obj.objection}&rdquo;
              </p>
              <p className="text-[#1D2930] leading-relaxed">{obj.answer}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* WhatsApp Follow-up Message */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">WhatsApp Follow-up Message</CardTitle>
          <button
            type="button"
            onClick={() => copyText("wa", analysis.whatsappMessage)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#FB8500]"
          >
            {copiedKey === "wa" ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedKey === "wa" ? "Copied" : "Copy"}</span>
          </button>
        </div>
        <p className="whitespace-pre-line rounded-xl bg-[#FEFAE0] p-3 text-xs leading-relaxed text-[#1D2930]">
          {analysis.whatsappMessage}
        </p>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Send on WhatsApp</span>
        </a>
      </Card>
    </div>
  );
}
