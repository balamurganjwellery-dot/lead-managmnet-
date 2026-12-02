"use client";

import React from "react";
import Link from "next/link";
import {
  Phone,
  Globe,
  MapPin,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import { InstagramIcon, FacebookIcon } from "@/components/ui/social-icons";
import { LeadDTO } from "@/types";
import { Card } from "@/components/ui/card";
import { LeadStatusBadge, VerificationBadge } from "@/components/ui/badge";

export function LeadCard({
  lead,
  detailBasePath = "/operator/my-leads",
}: {
  lead: LeadDTO;
  detailBasePath?: string;
}) {
  const hasWebsite = Boolean(lead.websiteUrl);
  const hasInstagram = Boolean(lead.instagramUrl);
  const hasFacebook = Boolean(lead.facebookUrl);
  const hasMaps = Boolean(lead.googleMapsUrl);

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
          <p className="mt-0.5 text-xs font-medium text-[#5C6B73]">
            {lead.businessCategory} · {lead.city}
          </p>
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

      {/* Online Presence Statuses */}
      <div className="grid grid-cols-3 gap-1.5 text-[10px]">
        <div className="rounded-lg border border-[#264653]/10 bg-slate-50/70 p-2">
          <p className="font-semibold text-[#5C6B73] mb-1">Website</p>
          <VerificationBadge status={lead.websiteStatus} />
        </div>
        <div className="rounded-lg border border-[#264653]/10 bg-slate-50/70 p-2">
          <p className="font-semibold text-[#5C6B73] mb-1">Instagram</p>
          <VerificationBadge
            status={lead.instagramUrl ? "FOUND" : "NOT_FOUND"}
          />
        </div>
        <div className="rounded-lg border border-[#264653]/10 bg-slate-50/70 p-2">
          <p className="font-semibold text-[#5C6B73] mb-1">Facebook</p>
          <VerificationBadge
            status={lead.facebookUrl ? "FOUND" : "NOT_FOUND"}
          />
        </div>
      </div>

      {/* Action Buttons - Only show external link buttons when URL exists */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <a
          href={`tel:${lead.phone.replace(/\s+/g, "")}`}
          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#FB8500] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#e07600] active:scale-[0.98]"
        >
          <Phone className="h-4 w-4" />
          <span>Call</span>
        </a>

        {hasWebsite && lead.websiteUrl && (
          <a
            href={lead.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#264653]/20 bg-white px-3 py-2 text-xs font-semibold text-[#264653] hover:bg-slate-50"
          >
            <Globe className="h-4 w-4" />
            <span>Website</span>
          </a>
        )}

        {hasInstagram && lead.instagramUrl && (
          <a
            href={lead.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#264653]/20 bg-white px-3 py-2 text-xs font-semibold text-[#264653] hover:bg-slate-50"
          >
            <InstagramIcon className="h-4 w-4" />
            <span>IG</span>
          </a>
        )}

        {hasFacebook && lead.facebookUrl && (
          <a
            href={lead.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#264653]/20 bg-white px-3 py-2 text-xs font-semibold text-[#264653] hover:bg-slate-50"
          >
            <FacebookIcon className="h-4 w-4" />
            <span>FB</span>
          </a>
        )}

        {hasMaps && lead.googleMapsUrl && (
          <a
            href={lead.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#264653]/20 bg-white px-3 py-2 text-xs font-semibold text-[#264653] hover:bg-slate-50"
          >
            <MapPin className="h-4 w-4" />
            <span>Maps</span>
          </a>
        )}

        <Link
          href={`${detailBasePath}/${lead.id}`}
          className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-[#264653] px-3 py-2 text-xs font-bold text-white hover:bg-[#1e3742]"
        >
          <span>Details</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </Card>
  );
}
