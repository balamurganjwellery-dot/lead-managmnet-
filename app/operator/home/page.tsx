"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  PhoneCall,
  Sparkles,
  CalendarClock,
  Handshake,
  Phone,
  ChevronRight,
  Plus,
  UserCircle,
} from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { OperatorBottomNav } from "@/components/mobile/bottom-nav";
import { AddLeadModal } from "@/components/leads/add-lead-modal";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LeadStatusBadge } from "@/components/ui/badge";
import { useAuth } from "@/components/providers/auth-provider";
import { LeadDTO } from "@/types";

interface OperatorDashboardData {
  summary: {
    assignedLeads: number;
    todaysCalls: number;
    completedCalls: number;
    pendingFollowUps: number;
    interestedLeads: number;
    meetingsScheduled: number;
  };
  todayLeads: LeadDTO[];
}

export default function OperatorHomePage() {
  const { user } = useAuth();
  const [data, setData] = useState<OperatorDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  const reloadDashboard = useCallback(async () => {
    const res = await fetch("/api/dashboard/operator", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as OperatorDashboardData;
      setData(json);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/dashboard/operator", { cache: "no-store" })
      .then((res) =>
        res.ok ? (res.json() as Promise<OperatorDashboardData>) : null
      )
      .then((json) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const s = data?.summary;
  const stats = [
    {
      label: "Assigned Leads",
      value: s?.assignedLeads ?? 0,
      icon: Briefcase,
      accent: "text-[#264653]",
      href: "/operator/my-leads",
    },
    {
      label: "Calls Today",
      value: s?.todaysCalls ?? 0,
      icon: PhoneCall,
      accent: "text-[#FB8500]",
      href: "/operator/calls",
    },
    {
      label: "Interested",
      value: s?.interestedLeads ?? 0,
      icon: Sparkles,
      accent: "text-[#FB8500]",
      href: "/operator/my-leads?filter=INTERESTED",
    },
    {
      label: "Pending Follow-ups",
      value: s?.pendingFollowUps ?? 0,
      icon: CalendarClock,
      accent: "text-amber-600",
      href: "/operator/follow-ups",
    },
    {
      label: "Meetings Scheduled",
      value: s?.meetingsScheduled ?? 0,
      icon: Handshake,
      accent: "text-emerald-600",
      href: "/operator/my-leads?filter=MEETING_SCHEDULED",
    },
  ];

  const todayList = data?.todayLeads ?? [];

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title={`Hi, ${user?.name.split(" ")[0] ?? "Operator"}`}
        subtitle="Zen Nova Solutions · Operator"
        rightSlot={
          <Link
            href="/operator/profile"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white"
            aria-label="Profile & Sign Out"
          >
            <UserCircle className="h-5 w-5" />
          </Link>
        }
      />

      <main className="flex-1 space-y-4 md:space-y-6 px-4 md:px-6 lg:px-8 pt-4 md:pt-6 pb-safe md:max-w-7xl md:mx-auto md:w-full">
        <section aria-label="Today Summary" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 md:gap-4">
          {stats.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`rounded-2xl border border-[#264653]/10 bg-white p-3.5 shadow-xs transition-all hover:border-[#FB8500]/60 active:scale-[0.98] ${idx === 4 ? "col-span-2 md:col-span-1 flex md:block items-center justify-between" : "block"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#5C6B73]">
                    {item.label}
                  </span>
                  <Icon className={`h-4 w-4 ${item.accent}`} />
                </div>
                <p
                  className={`text-2xl font-extrabold text-[#1D2930] ${idx === 4 ? "md:mt-1.5" : "mt-1.5"}`}
                >
                  {loading ? "—" : item.value}
                </p>
              </Link>
            );
          })}
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#5C6B73]">
              Today&apos;s Lead Queue
            </h2>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setAddOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Lead
              </Button>
              <Link
                href="/operator/my-leads"
                className="text-xs font-bold text-[#FB8500]"
              >
                View All ({s?.assignedLeads ?? 0}) →
              </Link>
            </div>
          </div>

          {!loading && todayList.length === 0 ? (
            <Card className="p-6 text-center space-y-2">
              <p className="text-sm font-bold text-[#1D2930]">
                No leads assigned yet
              </p>
              <p className="text-xs text-[#5C6B73]">
                Tap &ldquo;Add Lead&rdquo; above or wait for a Founder to assign
                leads.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 md:gap-4">
              {todayList.map((lead) => (
                <Card key={lead.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/operator/my-leads/${lead.id}`}
                        className="block truncate text-sm font-bold text-[#1D2930]"
                      >
                        {lead.businessName}
                      </Link>
                      <p className="truncate text-[11px] text-[#5C6B73]">
                        {lead.businessCategory} · {lead.city}
                      </p>
                    </div>
                    <LeadStatusBadge status={lead.leadStatus} />
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${lead.phone.replace(/\s+/g, "")}`}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#FB8500] px-3 py-2 text-xs font-bold text-white shadow-xs"
                    >
                      <Phone className="h-4 w-4" />
                      <span>Call {lead.phone}</span>
                    </a>
                    <Link
                      href={`/operator/my-leads/${lead.id}`}
                      className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-[#264653] px-3 py-2 text-xs font-bold text-white"
                    >
                      <span>Open</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>

      <AddLeadModal
        open={addOpen}
        isFounder={false}
        onClose={() => setAddOpen(false)}
        onCreated={reloadDashboard}
      />

      <OperatorBottomNav />
    </div>
  );
}
