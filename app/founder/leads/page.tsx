"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Globe,
  MapPin,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { FounderBottomNav } from "@/components/mobile/bottom-nav";
import { LeadCard } from "@/components/leads/lead-card";
import { AddLeadModal } from "@/components/leads/add-lead-modal";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  LEAD_STATUS_LABELS,
  LEAD_STATUS_VALUES,
  LeadDTO,
} from "@/types";
import { cn } from "@/lib/utils";

const PRIMARY_STATUSES = [
  "NEW",
  "INTERESTED",
  "FOLLOW_UP",
  "MEETING_SCHEDULED",
  "CONVERTED",
] as const;

const STATUS_STYLE_MAP: Record<
  string,
  { dot: string; active: string }
> = {
  NEW: { dot: "bg-[#264653]", active: "bg-[#264653] text-white border-[#264653]" },
  INTERESTED: { dot: "bg-[#FB8500]", active: "bg-[#FB8500] text-white border-[#FB8500]" },
  FOLLOW_UP: { dot: "bg-amber-500", active: "bg-amber-600 text-white border-amber-600" },
  MEETING_SCHEDULED: { dot: "bg-sky-600", active: "bg-sky-700 text-white border-sky-700" },
  CONVERTED: { dot: "bg-emerald-600", active: "bg-emerald-600 text-white border-emerald-600" },
  NO_WEBSITE: { dot: "bg-red-500", active: "bg-red-600 text-white border-red-600" },
  BROKEN_WEBSITE: { dot: "bg-rose-500", active: "bg-rose-600 text-white border-rose-600" },
  HAS_WEBSITE: { dot: "bg-teal-600", active: "bg-teal-700 text-white border-teal-700" },
  SOCIAL_MEDIA_ONLY: { dot: "bg-purple-500", active: "bg-purple-600 text-white border-purple-600" },
  NOT_INTERESTED: { dot: "bg-slate-500", active: "bg-slate-700 text-white border-slate-700" },
  INVALID_LEAD: { dot: "bg-zinc-400", active: "bg-zinc-600 text-white border-zinc-600" },
};

function FounderLeadsContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "ALL";
  const initialOperatorId = searchParams.get("operatorId") || "";
  const initialPresence = searchParams.get("presence") || "";
  const initialCampaignId = searchParams.get("campaignId") || "";

  const [leads, setLeads] = useState<LeadDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [operatorFilter, setOperatorFilter] = useState<string>(initialOperatorId);
  const [presenceFilter, setPresenceFilter] = useState<string>(initialPresence);
  const [campaignFilter, setCampaignFilter] = useState<string>(initialCampaignId);
  const [showAllFilters, setShowAllFilters] = useState(
    initialStatus !== "ALL" &&
      !(PRIMARY_STATUSES as readonly string[]).includes(initialStatus)
  );
  const [addOpen, setAddOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  const handleClearAllLeads = async () => {
    setClearingAll(true);
    try {
      const res = await fetch("/api/leads", { method: "DELETE" });
      if (res.ok) {
        setLeads([]);
        setConfirmClearAll(false);
      }
    } finally {
      setClearingAll(false);
    }
  };

  const handleDeleteLead = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
      if (res.ok) {
        setLeads((prev) => prev.filter((l) => l.id !== id));
        setConfirmDeleteId(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const fetchLeads = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (operatorFilter) params.set("operatorId", operatorFilter);
    if (presenceFilter) params.set("presence", presenceFilter);
    if (campaignFilter) params.set("campaignId", campaignFilter);
    if (search.trim()) params.set("search", search.trim());

    const res = await fetch(`/api/leads?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { leads?: LeadDTO[] };
      setLeads(data.leads ?? []);
    }
    setLoading(false);
  }, [statusFilter, operatorFilter, presenceFilter, campaignFilter, search]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (operatorFilter) params.set("operatorId", operatorFilter);
    if (presenceFilter) params.set("presence", presenceFilter);
    if (campaignFilter) params.set("campaignId", campaignFilter);
    if (search.trim()) params.set("search", search.trim());

    fetch(`/api/leads?${params.toString()}`, { cache: "no-store" })
      .then((res) => res.json() as Promise<{ leads?: LeadDTO[] }>)
      .then((data) => {
        if (active) setLeads(data.leads ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, operatorFilter, presenceFilter, campaignFilter, search]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="All Leads"
        subtitle={`${leads.length} lead(s) in database`}
        backHref="/founder/dashboard"
      />

      <main className="flex-1 space-y-3.5 md:space-y-5 px-4 md:px-6 lg:px-8 pt-3.5 md:pt-6 pb-safe md:max-w-7xl md:mx-auto md:w-full">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B73]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search business, city, phone..."
              className="h-11 w-full rounded-xl border border-[#264653]/15 bg-white pl-10 pr-9 text-sm text-[#1D2930] focus:border-[#264653] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#5C6B73]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <Button
            type="button"
            variant="secondary"
            onClick={() => setAddOpen(true)}
            className="shrink-0 px-3"
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </Button>
        </div>

        {operatorFilter && (
          <div className="flex items-center justify-between rounded-xl bg-[#264653] px-3 py-2 text-xs text-white">
            <span className="font-semibold">
              Filter: {operatorFilter === "ASSIGNED" ? "Assigned Leads" : operatorFilter}
            </span>
            <button
              type="button"
              onClick={() => setOperatorFilter("")}
              className="font-bold text-[#FB8500] hover:underline"
            >
              Clear
            </button>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setStatusFilter("ALL");
                setPresenceFilter("");
                setCampaignFilter("");
              }}
              className={cn(
                "inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold transition-all",
                statusFilter === "ALL" && !presenceFilter
                  ? "border-[#264653] bg-[#264653] text-white shadow-xs"
                  : "border-[#264653]/15 bg-white text-[#1D2930]"
              )}
            >
              <span>All</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setPresenceFilter((p) =>
                  p === "NO_ONLINE_PRESENCE" ? "" : "NO_ONLINE_PRESENCE"
                )
              }
              className={cn(
                "inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold transition-all",
                presenceFilter === "NO_ONLINE_PRESENCE"
                  ? "border-red-600 bg-red-600 text-white shadow-xs"
                  : "border-red-200 bg-red-50 text-red-700"
              )}
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  presenceFilter === "NO_ONLINE_PRESENCE" ? "bg-white" : "bg-red-600"
                )}
              />
              <span>No Website &amp; No Social</span>
            </button>

            {PRIMARY_STATUSES.map((st) => {
              const style = STATUS_STYLE_MAP[st] ?? {
                dot: "bg-[#264653]",
                active: "bg-[#264653] text-white border-[#264653]",
              };
              const isSelected = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    "inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold transition-all",
                    isSelected
                      ? `${style.active} shadow-xs`
                      : "border-[#264653]/15 bg-white text-[#1D2930]"
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      isSelected ? "bg-white" : style.dot
                    )}
                  />
                  <span>{LEAD_STATUS_LABELS[st]}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowAllFilters((v) => !v)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-dashed border-[#264653]/30 bg-[#FEFAE0] px-2.5 py-1 text-xs font-bold text-[#264653]"
            >
              <span>{showAllFilters ? "Less" : "More"}</span>
              {showAllFilters ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {showAllFilters && (
            <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#264653]/10 bg-white/80 p-2.5">
              {LEAD_STATUS_VALUES.filter(
                (st) => !(PRIMARY_STATUSES as readonly string[]).includes(st)
              ).map((st) => {
                const style = STATUS_STYLE_MAP[st] ?? {
                  dot: "bg-slate-400",
                  active: "bg-[#264653] text-white border-[#264653]",
                };
                const isSelected = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={cn(
                      "inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition-all",
                      isSelected
                        ? `${style.active} shadow-xs`
                        : "border-[#264653]/12 bg-white text-[#5C6B73]"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isSelected ? "bg-white" : style.dot
                      )}
                    />
                    <span>{LEAD_STATUS_LABELS[st]}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {leads.length > 0 && !loading && (
          <div className="flex items-center justify-end">
            {!confirmClearAll ? (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear All Leads ({leads.length})</span>
              </button>
            ) : (
              <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-red-300 bg-red-50 p-2.5 text-xs">
                <span className="font-bold text-red-800">
                  Delete ALL {leads.length} leads permanently?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="font-semibold text-[#5C6B73]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={clearingAll}
                    onClick={handleClearAllLeads}
                    className="rounded-lg bg-red-600 px-3 py-1 font-bold text-white"
                  >
                    {clearingAll ? "Clearing..." : "Yes, Delete All"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <Card className="p-6 text-center text-xs font-semibold text-[#5C6B73]">
            Loading leads...
          </Card>
        ) : leads.length === 0 ? (
          <Card className="p-6 text-center space-y-1.5">
            <p className="text-sm font-bold text-[#1D2930]">No leads found</p>
            <p className="text-xs text-[#5C6B73]">
              Tap &ldquo;+ Add&rdquo; above or upload an Excel file.
            </p>
          </Card>
        ) : (
          <>
            {/* Mobile & Tablet Card List (< 1024px — preserved mobile layout) */}
            <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 lg:hidden">
              {leads.map((lead) => (
                <div key={lead.id} className="space-y-1">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-semibold text-[#264653]">
                      {lead.assignedOperator
                        ? `Assigned to: ${lead.assignedOperator.name}`
                        : "Unassigned"}
                    </span>
                    {confirmDeleteId === lead.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[11px] font-semibold text-[#5C6B73]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === lead.id}
                          onClick={() => handleDeleteLead(lead.id)}
                          className="rounded-lg bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white"
                        >
                          {deletingId === lead.id ? "..." : "Confirm Delete"}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(lead.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                  <LeadCard lead={lead} />
                </div>
              ))}
            </div>

            {/* Desktop Data Table (>= 1024px) */}
            <Card className="hidden lg:block overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#264653]/12 bg-[#264653]/5 text-[11px] font-bold uppercase tracking-wider text-[#264653]">
                    <tr>
                      <th className="px-4 py-3">Business</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Website</th>
                      <th className="px-4 py-3">Priority</th>
                      <th className="px-4 py-3">Operator</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#264653]/10 bg-white">
                    {leads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-[#FEFAE0]/40">
                        <td className="px-4 py-3 font-bold text-[#1D2930]">
                          <Link
                            href={`/operator/my-leads/${lead.id}`}
                            className="hover:text-[#FB8500] hover:underline"
                          >
                            {lead.businessName}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[#5C6B73]">
                          {lead.businessCategory}
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#1D2930] whitespace-nowrap">
                          {lead.phone}
                        </td>
                        <td className="px-4 py-3 text-[#5C6B73]">
                          {lead.city}
                        </td>
                        <td className="px-4 py-3">
                          {lead.websiteUrl ? (
                            <a
                              href={lead.websiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                            >
                              <Globe className="h-3.5 w-3.5" />
                              <span>Website</span>
                            </a>
                          ) : (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                              NO WEBSITE
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-bold text-[#264653]">
                          {lead.priority || "MEDIUM"}
                        </td>
                        <td className="px-4 py-3 text-[#264653]">
                          {lead.assignedOperator?.name || (
                            <span className="text-[#5C6B73]">Unassigned</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {LEAD_STATUS_LABELS[lead.leadStatus]}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            {lead.googleMapsUrl && (
                              <a
                                href={lead.googleMapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg border border-[#264653]/15 px-2 py-1 text-[11px] font-semibold text-[#264653] hover:bg-[#FEFAE0]"
                                title="Open Google Maps"
                              >
                                <MapPin className="h-3.5 w-3.5" />
                              </a>
                            )}
                            <Link
                              href={`/operator/my-leads/${lead.id}`}
                              className="rounded-lg bg-[#264653] px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              Open
                            </Link>
                            {confirmDeleteId === lead.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-[11px] text-[#5C6B73]"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === lead.id}
                                  onClick={() => handleDeleteLead(lead.id)}
                                  className="rounded-lg bg-red-600 px-2 py-1 text-[11px] font-bold text-white"
                                >
                                  Confirm
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(lead.id)}
                                className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                                title="Delete Lead"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </main>

      <AddLeadModal
        open={addOpen}
        isFounder
        onClose={() => setAddOpen(false)}
        onCreated={fetchLeads}
      />

      <FounderBottomNav />
    </div>
  );
}

export default function FounderLeadsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#FEFAE0] text-sm font-semibold text-[#264653]">
          Loading leads...
        </div>
      }
    >
      <FounderLeadsContent />
    </Suspense>
  );
}
