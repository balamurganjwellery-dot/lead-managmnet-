"use client";

import React from "react";
import Link from "next/link";
import {
  Phone,
  Globe,
  MapPin,
  ChevronRight,
  AlertTriangle,
  Search,
} from "lucide-react";
import { InstagramIcon, FacebookIcon } from "@/components/ui/social-icons";
import { LeadDTO } from "@/types";
import { Card } from "@/components/ui/card";
import { LeadStatusBadge } from "@/components/ui/badge";

export function LeadCard({
  lead,
  detailBasePath = "/operator/my-leads",
}: {
  lead: LeadDTO;
  detailBasePath?: string;
}) {
  const hasWebsite = Boolean(lead.websiteUrl);
  const q = encodeURIComponent(
    `${lead.businessName} ${lead.city || ""}`.trim()
  );
  const googleSearchUrl = `https://www.google.com/search?q=${q}`;
  const mapsUrl =
    lead.googleMapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${q}`;

  return (
    <Card className="p-4 space-y-3">
      {/* Top Row: Business Name + Lead Status */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            href={`${detailBasePath}/${lead.id}`}
            className="block text-base font-bold text-[#1D2930] hover:text-[#264653] leading-snug"
          >
            {lead.businessName}
          </Link>
          {(lead.businessCategory || lead.city) && (
            <p className="mt-0.5 text-xs font-medium text-[#5C6B73]">
              {[lead.businessCategory, lead.city].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>
        <LeadStatusBadge status={lead.leadStatus} />
      </div>

      {/* Phone + NO WEBSITE indicator */}
      <div className="flex items-center justify-between rounded-xl bg-[#FEFAE0]/80 px-3 py-2 text-xs">
        <span className="font-semibold text-[#1D2930]">{lead.phone}</span>
        {!hasWebsite && (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-red-700">
            <AlertTriangle className="h-3 w-3" />
            NO WEBSITE
          </span>
        )}
      </div>

      {/* 1-Tap Search & Profile Pills (matches Founder Research) */}
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {lead.websiteUrl ? (
          <a
            href={lead.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800"
          >
            <Globe className="h-3 w-3" />
            <span>Open Website</span>
          </a>
        ) : (
          <a
            href={googleSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-[#264653]/20 bg-white px-2.5 py-1 font-semibold text-[#264653]"
          >
            <Search className="h-3 w-3" />
            <span>Search Web</span>
          </a>
        )}

        <a
          href={mapsUrl}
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

      {/* Primary Action Row */}
      <div className="flex items-center gap-2">
        <a
          href={`tel:${lead.phone.replace(/\s+/g, "")}`}
          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#FB8500] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#e07600] active:scale-[0.98]"
        >
          <Phone className="h-4 w-4" />
          <span>Call</span>
        </a>

        <Link
          href={`${detailBasePath}/${lead.id}`}
          className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-[#264653] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e3742]"
        >
          <span>Open</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </Card>
  );
}
