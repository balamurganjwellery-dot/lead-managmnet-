"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  SearchCheck,
  GitBranch,
  Download,
  PhoneCall,
  Users,
  CalendarClock,
  CheckCircle2,
  Sparkles,
  UserPlus,
  Handshake,
} from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { FounderBottomNav } from "@/components/mobile/bottom-nav";
import { Card, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/providers/auth-provider";

interface FounderDashboardData {
  summary: {
    totalLeads: number;
    assignedLeads: number;
    unassignedLeads: number;
    callsCompleted: number;
    interestedLeads: number;
    followUpsDue: number;
    meetingsScheduled: number;
    convertedLeads: number;
  };
  operatorStats: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    isActive: boolean;
    assignedCount: number;
    callsCompleted: number;
    interestedCount: number;
    followUpsCount: number;
    meetingsScheduled: number;
  }[];
}

export default function FounderDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<FounderDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/dashboard/founder", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load dashboard");
        return (await res.json()) as FounderDashboardData;
      })
      .then((json) => {
        if (active) setData(json);
      })
      .catch(() => {
        if (active) setError("Could not load dashboard metrics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const s = data?.summary;
  const summaryCards = [
    { label: "Total Leads", value: s?.totalLeads ?? 0, icon: Users, accent: "text-[#264653]", href: "/founder/leads" },
    { label: "Assigned Leads", value: s?.assignedLeads ?? 0, icon: UserPlus, accent: "text-[#264653]", href: "/founder/leads?operatorId=ASSIGNED" },
    { label: "Unassigned", value: s?.unassignedLeads ?? 0, icon: Sparkles, accent: "text-[#FB8500]", href: "/founder/assignment" },
    { label: "Calls Completed", value: s?.callsCompleted ?? 0, icon: PhoneCall, accent: "text-[#264653]", href: "/founder/leads" },
    { label: "Interested Leads", value: s?.interestedLeads ?? 0, icon: Sparkles, accent: "text-[#FB8500]", href: "/founder/leads?status=INTERESTED" },
    { label: "Follow-ups Due", value: s?.followUpsDue ?? 0, icon: CalendarClock, accent: "text-amber-600", href: "/founder/leads?status=FOLLOW_UP" },
    { label: "Meetings Fixed", value: s?.meetingsScheduled ?? 0, icon: Handshake, accent: "text-[#264653]", href: "/founder/leads?status=MEETING_SCHEDULED" },
    { label: "Converted Leads", value: s?.convertedLeads ?? 0, icon: CheckCircle2, accent: "text-emerald-600", href: "/founder/leads?status=CONVERTED" },
  ];

  const quickTools = [
    { href: "/founder/generate", label: "Generate Leads", icon: Sparkles },
    { href: "/founder/campaigns", label: "Campaigns", icon: SearchCheck },
    { href: "/founder/upload", label: "Excel Import/Export", icon: FileSpreadsheet },
    { href: "/founder/assignment", label: "Assign Leads", icon: GitBranch },
    { href: "/founder/reports", label: "Reports", icon: Download },
    { href: "/founder/settings", label: "Settings", icon: Users },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="Founder Dashboard"
        subtitle={`${user?.name ?? "Founder"} · Zen Nova Solutions`}
      />

      <main className="flex-1 space-y-4 md:space-y-6 px-4 md:px-6 lg:px-8 pt-4 md:pt-6 pb-safe md:max-w-7xl md:mx-auto md:w-full">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* 8 Clickable Summary Cards in clean 2-col mobile grid, 4-col desktop grid */}
        <section aria-label="Lead Summary" className="grid grid-cols-2 md:grid-cols-4 gap-2.5 md:gap-4">
          {summaryCards.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className="block rounded-2xl border border-[#264653]/10 bg-white p-3.5 shadow-xs transition-all hover:border-[#FB8500]/60 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#5C6B73]">
                    {item.label}
                  </span>
                  <Icon className={`h-4 w-4 ${item.accent}`} />
                </div>
                <p className="mt-1.5 text-2xl font-extrabold text-[#1D2930]">
                  {loading ? "—" : item.value}
                </p>
              </Link>
            );
          })}
        </section>

        {/* Quick Founder Actions */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#5C6B73]">
            Founder Actions
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 md:gap-3">
            {quickTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.href}
                  href={tool.href}
                  className="flex min-h-[48px] items-center gap-2.5 rounded-2xl border border-[#264653]/12 bg-white px-3.5 py-3 text-xs font-bold text-[#264653] shadow-xs hover:bg-[#264653] hover:text-white transition-colors"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#FB8500]" />
                  <span className="truncate">{tool.label}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Operator Performance Section */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#5C6B73]">
              Operator Performance ({data?.operatorStats.length ?? 0})
            </h2>
            <Link
              href="/founder/operators"
              className="text-xs font-semibold text-[#FB8500]"
            >
              Manage Team →
            </Link>
          </div>

          {!loading && (!data || data.operatorStats.length === 0) ? (
            <Card className="p-5 text-center space-y-2">
              <p className="text-sm font-bold text-[#1D2930]">
                No operators created yet
              </p>
              <p className="text-xs text-[#5C6B73]">
                Add up to 5 operators in Manage Team to start assigning leads.
              </p>
              <Link
                href="/founder/operators"
                className="inline-block text-xs font-bold text-[#FB8500]"
              >
                + Add Operator
              </Link>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 md:gap-4">
              {data?.operatorStats.map((op) => {
                const initials = op.name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <Card key={op.id} className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#264653] text-xs font-bold text-white">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <CardTitle className="truncate text-sm">
                            {op.name}
                          </CardTitle>
                          <p className="truncate text-[11px] text-[#5C6B73]">
                            {op.phone || op.email}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#264653]/10 px-2.5 py-1 text-[11px] font-bold text-[#264653]">
                        {op.assignedCount} Leads
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[#FEFAE0]/70 p-2 text-center">
                      <div>
                        <p className="text-[10px] font-medium text-[#5C6B73]">
                          Calls
                        </p>
                        <p className="text-sm font-bold text-[#1D2930]">
                          {op.callsCompleted}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium text-[#5C6B73]">
                          Interested
                        </p>
                        <p className="text-sm font-bold text-[#FB8500]">
                          {op.interestedCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium text-[#5C6B73]">
                          Follow-ups
                        </p>
                        <p className="text-sm font-bold text-[#1D2930]">
                          {op.followUpsCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-medium text-[#5C6B73]">
                          Meetings
                        </p>
                        <p className="text-sm font-bold text-emerald-700">
                          {op.meetingsScheduled}
                        </p>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <FounderBottomNav />
    </div>
  );
}
