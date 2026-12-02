"use client";

import React from "react";
import Link from "next/link";
import { LogOut, ShieldCheck, Smartphone } from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { OperatorBottomNav } from "@/components/mobile/bottom-nav";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";

export default function OperatorProfilePage() {
  const { user, logout } = useAuth();

  const initials = (user?.name || "OP")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="Profile"
        subtitle="Zen Nova Solutions · Account"
      />

      <main className="flex-1 space-y-4 px-4 pt-4 pb-safe">
        <Card className="p-4 flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#264653] text-base font-extrabold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <CardTitle className="truncate">
              {user?.name ?? "Team Member"}
            </CardTitle>
            <p className="truncate text-xs text-[#5C6B73]">
              {user?.email ?? ""}
            </p>
            <p className="text-xs font-semibold text-[#FB8500]">
              {user?.role ?? "OPERATOR"}
            </p>
          </div>
        </Card>

        {user?.role === "FOUNDER" && (
          <Link href="/founder/dashboard" className="block">
            <Button type="button" variant="secondary" className="w-full">
              <ShieldCheck className="h-4 w-4" />
              Open Founder Dashboard
            </Button>
          </Link>
        )}

        <Card className="p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#264653]">
            <Smartphone className="h-4 w-4 text-[#FB8500]" />
            <span>Cloudflare D1 Connected</span>
          </div>
          <p className="text-xs leading-relaxed text-[#5C6B73]">
            All calls, follow-ups, and online presence reviews are permanently
            saved to Cloudflare D1.
          </p>
        </Card>

        <Button
          type="button"
          variant="danger"
          onClick={logout}
          className="w-full"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </main>

      <OperatorBottomNav />
    </div>
  );
}
