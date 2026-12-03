"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Phone, Clock, ClipboardEdit, UserCircle } from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { OperatorBottomNav } from "@/components/mobile/bottom-nav";
import { Card } from "@/components/ui/card";
import { LeadStatusBadge } from "@/components/ui/badge";
import { CALL_STATUS_LABELS, CallStatusEnum } from "@/types";
import { formatDateShort } from "@/lib/utils";

interface CallRow {
  id: string;
  leadId: string;
  callStatus: CallStatusEnum;
  callNotes: string | null;
  calledAt: string;
  businessName: string;
  phone: string;
  city: string;
  leadStatus: string;
}

export default function OperatorCallsPage() {
  const [calls, setCalls] = useState<CallRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/operator/calls", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ calls?: CallRow[] }>) : null))
      .then((json) => {
        if (active && json) setCalls(json.calls ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="My Calls"
        subtitle={`${calls.length} recorded call(s)`}
        rightSlot={
          <Link
            href="/operator/profile"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white"
            aria-label="Profile"
          >
            <UserCircle className="h-5 w-5" />
          </Link>
        }
      />

      <main className="flex-1 space-y-3 px-4 pt-4 pb-safe">
        {loading ? (
          <Card className="p-6 text-center text-xs text-[#5C6B73]">
            Loading call history...
          </Card>
        ) : calls.length === 0 ? (
          <Card className="p-6 text-center space-y-2">
            <p className="text-sm font-bold text-[#1D2930]">
              No calls logged yet
            </p>
            <p className="text-xs text-[#5C6B73]">
              Open any lead, make a call, and save the call status to see it
              here.
            </p>
          </Card>
        ) : (
          calls.map((c) => (
            <Card key={c.id} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/operator/my-leads/${c.leadId}`}
                    className="block truncate text-base font-bold text-[#1D2930]"
                  >
                    {c.businessName}
                  </Link>
                  <p className="text-xs text-[#5C6B73]">
                    {c.phone}
                    {c.city ? ` · ${c.city}` : ""}
                  </p>
                </div>
                <LeadStatusBadge status={c.leadStatus} />
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#264653]">
                  Outcome: {CALL_STATUS_LABELS[c.callStatus]}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#5C6B73]">
                  <Clock className="h-3 w-3" />
                  {formatDateShort(c.calledAt)}
                </span>
              </div>

              {c.callNotes && (
                <p className="rounded-xl bg-[#FEFAE0]/80 p-2.5 text-xs text-[#1D2930]">
                  {c.callNotes}
                </p>
              )}

              <div className="flex items-center gap-2">
                <a
                  href={`tel:${c.phone.replace(/\s+/g, "")}`}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#FB8500] px-3 py-2 text-xs font-bold text-white"
                >
                  <Phone className="h-4 w-4" />
                  <span>Call Again</span>
                </a>
                <Link
                  href={`/operator/my-leads/${c.leadId}?tab=call`}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#264653] px-3 py-2 text-xs font-bold text-white"
                >
                  <ClipboardEdit className="h-4 w-4" />
                  <span>Update Status</span>
                </Link>
              </div>
            </Card>
          ))
        )}
      </main>

      <OperatorBottomNav />
    </div>
  );
}
