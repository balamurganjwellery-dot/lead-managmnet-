"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Search, X } from "lucide-react";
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

function FounderLeadsContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "ALL";
  const initialOperatorId = searchParams.get("operatorId") || "";

  const [leads, setLeads] = useState<LeadDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [operatorFilter, setOperatorFilter] = useState<string>(initialOperatorId);
  const [addOpen, setAddOpen] = useState(false);

  const fetchLeads = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (operatorFilter) params.set("operatorId", operatorFilter);
    if (search.trim()) params.set("search", search.trim());

    const res = await fetch(`/api/leads?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { leads?: LeadDTO[] };
      setLeads(data.leads ?? []);
    }
    setLoading(false);
  }, [statusFilter, operatorFilter, search]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (operatorFilter) params.set("operatorId", operatorFilter);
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
  }, [statusFilter, operatorFilter, search]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="All Leads"
        subtitle={`${leads.length} lead(s) in database`}
        backHref="/founder/dashboard"
      />

      <main className="flex-1 space-y-3.5 px-4 pt-3.5 pb-safe">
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

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={cn(
              "min-h-[32px] rounded-full px-3 py-1 text-xs font-semibold",
              statusFilter === "ALL"
                ? "bg-[#264653] text-white"
                : "border border-[#264653]/15 bg-white text-[#5C6B73]"
            )}
          >
            All
          </button>
          {LEAD_STATUS_VALUES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "min-h-[32px] rounded-full px-3 py-1 text-xs font-semibold",
                statusFilter === st
                  ? "bg-[#FB8500] text-white"
                  : "border border-[#264653]/15 bg-white text-[#5C6B73]"
              )}
            >
              {LEAD_STATUS_LABELS[st]}
            </button>
          ))}
        </div>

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
          <div className="space-y-3">
            {leads.map((lead) => (
              <div key={lead.id} className="space-y-1">
                {lead.assignedOperator && (
                  <p className="px-1 text-[11px] font-semibold text-[#264653]">
                    Assigned to: {lead.assignedOperator.name}
                  </p>
                )}
                <LeadCard lead={lead} />
              </div>
            ))}
          </div>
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
