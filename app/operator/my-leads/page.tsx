"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Globe, MapPin, Phone, Plus, Search, Trash2, X } from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { OperatorBottomNav } from "@/components/mobile/bottom-nav";
import { LeadCard } from "@/components/leads/lead-card";
import { AddLeadModal } from "@/components/leads/add-lead-modal";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { LeadDTO } from "@/types";
import { cn } from "@/lib/utils";

type FilterOption =
  | "ALL"
  | "NO_ONLINE_PRESENCE"
  | "NO_WEBSITE"
  | "INTERESTED"
  | "FOLLOW_UP"
  | "MEETING_SCHEDULED"
  | "NEW";

const FILTERS: { key: FilterOption; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "NO_ONLINE_PRESENCE", label: "No Web & Social" },
  { key: "NO_WEBSITE", label: "No Website" },
  { key: "NEW", label: "New" },
  { key: "INTERESTED", label: "Interested" },
  { key: "FOLLOW_UP", label: "Follow-up" },
  { key: "MEETING_SCHEDULED", label: "Meetings" },
];

function OperatorMyLeadsContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const urlFilter = searchParams.get("filter") as FilterOption | null;
  const initialFilter: FilterOption =
    urlFilter && FILTERS.some((f) => f.key === urlFilter) ? urlFilter : "ALL";

  const [leads, setLeads] = useState<LeadDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterOption>(initialFilter);
  const [addOpen, setAddOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  const handleClearAllMyLeads = async () => {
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

  const fetchMyLeads = useCallback(async () => {
    const res = await fetch("/api/leads", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { leads: LeadDTO[] };
      setLeads(data.leads ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/leads", { cache: "no-store" })
      .then((res) =>
        res.ok ? (res.json() as Promise<{ leads: LeadDTO[] }>) : { leads: [] }
      )
      .then((data) => {
        if (active) setLeads(data.leads ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        lead.businessName.toLowerCase().includes(q) ||
        lead.businessCategory.toLowerCase().includes(q) ||
        lead.city.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q);

      if (!matchesQuery) return false;
      if (activeFilter === "NO_ONLINE_PRESENCE")
        return !lead.websiteUrl && !lead.instagramUrl && !lead.facebookUrl;
      if (activeFilter === "NO_WEBSITE") return !lead.websiteUrl;
      if (activeFilter === "NEW") return lead.leadStatus === "NEW";
      if (activeFilter === "INTERESTED")
        return lead.leadStatus === "INTERESTED";
      if (activeFilter === "FOLLOW_UP") return lead.leadStatus === "FOLLOW_UP";
      if (activeFilter === "MEETING_SCHEDULED")
        return lead.leadStatus === "MEETING_SCHEDULED";
      return true;
    });
  }, [leads, query, activeFilter]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="My Leads"
        subtitle={`${leads.length} Assigned to ${user?.name.split(" ")[0] ?? "You"}`}
      />

      <main className="flex-1 space-y-3.5 md:space-y-5 px-4 md:px-6 lg:px-8 pt-3.5 md:pt-6 pb-safe md:max-w-7xl md:mx-auto md:w-full">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B73]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search business, category, area..."
              className="h-11 w-full rounded-xl border border-[#264653]/15 bg-white pl-10 pr-9 text-sm text-[#1D2930] placeholder:text-[#5C6B73]/70 focus:border-[#264653] focus:outline-none focus:ring-2 focus:ring-[#264653]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#5C6B73]"
                aria-label="Clear search"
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

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setActiveFilter(f.key)}
                className={cn(
                  "min-h-[34px] rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                  activeFilter === f.key
                    ? "bg-[#264653] text-white shadow-xs"
                    : "border border-[#264653]/15 bg-white text-[#5C6B73] hover:text-[#1D2930]"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {leads.length > 0 && !loading && (
            <div>
              {!confirmClearAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete All Leads ({leads.length})</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-xs">
                  <span className="font-bold text-red-800">
                    Delete ALL {leads.length} leads?
                  </span>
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
                    onClick={handleClearAllMyLeads}
                    className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white"
                  >
                    {clearingAll ? "Deleting..." : "Yes, Delete All"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <Card className="p-6 text-center text-xs font-semibold text-[#5C6B73]">
            Loading your assigned leads...
          </Card>
        ) : filteredLeads.length === 0 ? (
          <Card className="p-6 text-center space-y-1.5">
            <p className="text-sm font-bold text-[#1D2930]">
              No matching leads found
            </p>
            <p className="text-xs text-[#5C6B73]">
              Tap &ldquo;+ Add&rdquo; above to add a lead or adjust filters.
            </p>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:hidden">
              {filteredLeads.map((lead) => (
                <div key={lead.id} className="space-y-1">
                  <div className="flex items-center justify-end px-1">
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

            {/* Desktop Table (>= 1024px) */}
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
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#264653]/10 bg-white">
                    {filteredLeads.map((lead) => (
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
                              <span>Open</span>
                            </a>
                          ) : (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                              NO WEBSITE
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {lead.leadStatus.replace(/_/g, " ")}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <a
                              href={`tel:${lead.phone.replace(/\s+/g, "")}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#FB8500] px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              <Phone className="h-3 w-3" />
                              <span>Call</span>
                            </a>
                            {lead.googleMapsUrl && (
                              <a
                                href={lead.googleMapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-lg border border-[#264653]/15 px-2 py-1 text-[11px] font-semibold text-[#264653] hover:bg-[#FEFAE0]"
                                title="Open Maps"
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
        isFounder={false}
        onClose={() => setAddOpen(false)}
        onCreated={fetchMyLeads}
      />

      <OperatorBottomNav />
    </div>
  );
}

export default function OperatorMyLeadsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#FEFAE0] text-sm font-semibold text-[#264653]">
          Loading leads...
        </div>
      }
    >
      <OperatorMyLeadsContent />
    </Suspense>
  );
}
