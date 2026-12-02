"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Phone, Calendar, ClipboardEdit, CheckCircle2 } from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { OperatorBottomNav } from "@/components/mobile/bottom-nav";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LeadStatusBadge } from "@/components/ui/badge";
import { cn, formatDateShort } from "@/lib/utils";
import { useTodayISO } from "@/lib/use-today";

type FollowUpTab = "TODAY" | "OVERDUE" | "UPCOMING" | "COMPLETED";

interface FollowUpRow {
  id: string;
  leadId: string;
  followUpDate: string;
  followUpTime: string | null;
  notes: string | null;
  status: "PENDING" | "COMPLETED" | "CANCELLED";
  businessName: string;
  phone: string;
  city: string;
  leadStatus: string;
}

const TABS: { key: FollowUpTab; label: string }[] = [
  { key: "TODAY", label: "Today" },
  { key: "OVERDUE", label: "Overdue" },
  { key: "UPCOMING", label: "Upcoming" },
  { key: "COMPLETED", label: "Completed" },
];

export default function OperatorFollowUpsPage() {
  const [rows, setRows] = useState<FollowUpRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<FollowUpTab>("TODAY");
  const today = useTodayISO();

  const loadFollowUps = useCallback(async () => {
    try {
      const res = await fetch("/api/follow-ups", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as { followUps: FollowUpRow[] };
        setRows(json.followUps ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFollowUps();
  }, [loadFollowUps]);

  const buckets = useMemo(() => {
    return {
      TODAY: rows.filter(
        (r) => r.status === "PENDING" && r.followUpDate === today
      ),
      OVERDUE: rows.filter(
        (r) => r.status === "PENDING" && today && r.followUpDate < today
      ),
      UPCOMING: rows.filter(
        (r) => r.status === "PENDING" && today && r.followUpDate > today
      ),
      COMPLETED: rows.filter((r) => r.status === "COMPLETED"),
    };
  }, [rows, today]);

  const markCompleted = async (followUpId: string) => {
    const res = await fetch("/api/follow-ups", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ followUpId, status: "COMPLETED" }),
    });
    if (res.ok) {
      await loadFollowUps();
    }
  };

  const activeList = buckets[activeTab];

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="Follow-ups"
        subtitle="Stay on top of scheduled callbacks"
      />

      <main className="flex-1 space-y-3.5 px-4 pt-3.5 pb-safe">
        <div className="grid grid-cols-4 gap-1 rounded-2xl border border-[#264653]/12 bg-white p-1">
          {TABS.map((tab) => {
            const count = buckets[tab.key].length;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "flex min-h-[40px] flex-col items-center justify-center rounded-xl px-1 py-1 text-[11px] font-bold transition-colors",
                  isActive
                    ? "bg-[#264653] text-white shadow-xs"
                    : "text-[#5C6B73] hover:text-[#1D2930]"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "text-[10px]",
                    isActive ? "text-[#FB8500]" : "text-[#5C6B73]/80"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <Card className="p-6 text-center text-xs text-[#5C6B73]">
            Loading follow-ups...
          </Card>
        ) : activeList.length === 0 ? (
          <Card className="p-6 text-center space-y-1.5">
            <p className="text-sm font-bold text-[#1D2930]">
              No {activeTab.toLowerCase()} follow-ups
            </p>
            <p className="text-xs text-[#5C6B73]">
              Follow-up dates saved from Call Update will appear here.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {activeList.map((item) => (
              <Card key={item.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/operator/my-leads/${item.leadId}`}
                      className="block text-base font-bold text-[#1D2930]"
                    >
                      {item.businessName}
                    </Link>
                    <p className="text-xs font-medium text-[#5C6B73]">
                      {item.phone} · {item.city}
                    </p>
                  </div>
                  <LeadStatusBadge status={item.leadStatus} />
                </div>

                {item.notes && (
                  <div className="rounded-xl bg-[#FEFAE0]/80 p-3 text-xs text-[#1D2930]">
                    <span className="font-bold text-[#264653]">Notes: </span>
                    {item.notes}
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-[#5C6B73]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Calendar className="h-3.5 w-3.5 text-[#FB8500]" />
                    {formatDateShort(item.followUpDate)}
                    {item.followUpTime ? ` · ${item.followUpTime}` : ""}
                  </span>
                  {item.status === "PENDING" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => markCompleted(item.id)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Done
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${item.phone.replace(/\s+/g, "")}`}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#FB8500] px-3 py-2 text-xs font-bold text-white"
                  >
                    <Phone className="h-4 w-4" />
                    <span>Call Now</span>
                  </a>
                  <Link
                    href={`/operator/my-leads/${item.leadId}?tab=call`}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#264653] px-3 py-2 text-xs font-bold text-white"
                  >
                    <ClipboardEdit className="h-4 w-4" />
                    <span>Log Call</span>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      <OperatorBottomNav />
    </div>
  );
}
