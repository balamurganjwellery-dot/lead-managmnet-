"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Search, X } from "lucide-react";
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
  | "NO_WEBSITE"
  | "INTERESTED"
  | "FOLLOW_UP"
  | "MEETING_SCHEDULED"
  | "NEW";

const FILTERS: { key: FilterOption; label: string }[] = [
  { key: "ALL", label: "All" },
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

      <main className="flex-1 space-y-3.5 px-4 pt-3.5 pb-safe">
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
          <div className="space-y-3">
            {filteredLeads.map((lead) => (
              <LeadCard key={lead.id} lead={lead} />
            ))}
          </div>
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
