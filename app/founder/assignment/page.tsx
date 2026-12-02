"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, UserCheck } from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { FounderBottomNav } from "@/components/mobile/bottom-nav";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LeadStatusBadge } from "@/components/ui/badge";
import { LeadDTO } from "@/types";
import { cn } from "@/lib/utils";

interface OperatorRow {
  id: string;
  name: string;
  email: string;
  role: "FOUNDER" | "OPERATOR";
  isActive: boolean;
}

export default function FounderAssignmentPage() {
  const [leads, setLeads] = useState<LeadDTO[]>([]);
  const [operators, setOperators] = useState<OperatorRow[]>([]);
  const [selectedOperatorId, setSelectedOperatorId] = useState<string>("");
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(
    new Set()
  );
  const [filterMode, setFilterMode] = useState<"UNASSIGNED" | "ALL">(
    "UNASSIGNED"
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [leadsRes, usersRes] = await Promise.all([
        fetch("/api/leads", { cache: "no-store" }),
        fetch("/api/users", { cache: "no-store" }),
      ]);
      const leadsJson = (await leadsRes.json()) as { leads?: LeadDTO[] };
      const usersJson = (await usersRes.json()) as { users?: OperatorRow[] };

      const activeOps = (usersJson.users ?? []).filter(
        (u) => u.role === "OPERATOR" && u.isActive
      );
      setOperators(activeOps);
      if (activeOps.length > 0 && !selectedOperatorId) {
        setSelectedOperatorId(activeOps[0].id);
      }
      setLeads(leadsJson.leads ?? []);
    } catch {
      setError("Failed to load leads and operators.");
    } finally {
      setLoading(false);
    }
  }, [selectedOperatorId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/leads", { cache: "no-store" }).then((r) => r.json() as Promise<{ leads?: LeadDTO[] }>),
      fetch("/api/users", { cache: "no-store" }).then((r) => r.json() as Promise<{ users?: OperatorRow[] }>),
    ])
      .then(([leadsJson, usersJson]) => {
        if (!active) return;
        const activeOps = (usersJson.users ?? []).filter(
          (u) => u.role === "OPERATOR" && u.isActive
        );
        setOperators(activeOps);
        if (activeOps.length > 0) {
          setSelectedOperatorId((prev) => prev || activeOps[0].id);
        }
        setLeads(leadsJson.leads ?? []);
      })
      .catch(() => {
        if (active) setError("Failed to load leads and operators.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visibleLeads =
    filterMode === "UNASSIGNED"
      ? leads.filter((l) => !l.assignedOperator)
      : leads;

  const toggleLead = (id: string) => {
    setSelectedLeadIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAssign = async () => {
    setError(null);
    setFeedback(null);
    if (!selectedOperatorId) {
      setError("Please select an active operator.");
      return;
    }
    if (selectedLeadIds.size === 0) {
      setError("Select at least one lead to assign.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/leads/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operatorId: selectedOperatorId,
          leadIds: Array.from(selectedLeadIds),
        }),
      });
      const json = (await res.json()) as {
        assignedCount?: number;
        operatorName?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error || "Assignment failed.");
        return;
      }
      setFeedback(
        `Assigned ${json.assignedCount} lead(s) to ${json.operatorName}.`
      );
      setSelectedLeadIds(new Set());
      await loadData();
    } catch {
      setError("Network error while assigning leads.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="Assign Leads"
        subtitle="Founder Controlled · Preserves History"
        backHref="/founder/dashboard"
      />

      <main className="flex-1 space-y-3.5 px-4 pt-4 pb-safe">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Select Operator */}
        <Card className="p-4 space-y-2.5">
          <CardTitle className="text-sm">1. Select Active Operator</CardTitle>
          {operators.length === 0 ? (
            <p className="text-xs text-[#5C6B73]">
              No active operators found. Create an operator in the Operators
              tab first.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {operators.map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setSelectedOperatorId(op.id)}
                  className={cn(
                    "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors",
                    selectedOperatorId === op.id
                      ? "bg-[#264653] text-white"
                      : "border border-[#264653]/20 bg-white text-[#1D2930]"
                  )}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>{op.name}</span>
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Filter & Select Leads */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setFilterMode("UNASSIGNED")}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-bold",
                filterMode === "UNASSIGNED"
                  ? "bg-[#264653] text-white"
                  : "bg-white text-[#5C6B73]"
              )}
            >
              Unassigned ({leads.filter((l) => !l.assignedOperator).length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("ALL")}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-bold",
                filterMode === "ALL"
                  ? "bg-[#264653] text-white"
                  : "bg-white text-[#5C6B73]"
              )}
            >
              All / Reassign ({leads.length})
            </button>
          </div>
          {visibleLeads.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setSelectedLeadIds(
                  selectedLeadIds.size === visibleLeads.length
                    ? new Set()
                    : new Set(visibleLeads.map((l) => l.id))
                )
              }
              className="text-xs font-bold text-[#FB8500]"
            >
              {selectedLeadIds.size === visibleLeads.length
                ? "Clear All"
                : "Select All"}
            </button>
          )}
        </div>

        {loading ? (
          <Card className="p-5 text-center text-xs text-[#5C6B73]">
            Loading leads...
          </Card>
        ) : visibleLeads.length === 0 ? (
          <Card className="p-5 text-center text-xs text-[#5C6B73]">
            No leads in this view.
          </Card>
        ) : (
          <div className="space-y-2">
            {visibleLeads.map((lead) => {
              const checked = selectedLeadIds.has(lead.id);
              return (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => toggleLead(lead.id)}
                  className={cn(
                    "w-full text-left rounded-2xl border p-3.5 transition-colors",
                    checked
                      ? "border-[#FB8500] bg-[#FB8500]/10"
                      : "border-[#264653]/12 bg-white"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#1D2930]">
                        {lead.businessName}
                      </p>
                      <p className="truncate text-[11px] text-[#5C6B73]">
                        {lead.businessCategory} · {lead.city} · {lead.phone}
                      </p>
                      {lead.assignedOperator && (
                        <p className="mt-1 text-[11px] font-semibold text-[#264653]">
                          Currently: {lead.assignedOperator.name}
                        </p>
                      )}
                    </div>
                    <LeadStatusBadge status={lead.leadStatus} />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="w-full"
          disabled={
            submitting || selectedLeadIds.size === 0 || !selectedOperatorId
          }
          onClick={handleAssign}
        >
          {submitting
            ? "Assigning..."
            : `Assign ${selectedLeadIds.size} Selected Lead(s)`}
        </Button>
      </main>

      <FounderBottomNav />
    </div>
  );
}
