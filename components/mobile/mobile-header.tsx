"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, UserCheck } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";

interface MobileHeaderProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  rightSlot?: React.ReactNode;
}

export function MobileHeader({
  title,
  subtitle,
  backHref,
  rightSlot,
}: MobileHeaderProps) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-[#264653]/12 bg-[#264653] text-white px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {backHref && (
            <Link
              href={backHref}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 active:scale-95"
              aria-label="Go back"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
          )}
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="truncate text-[11px] text-white/75">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rightSlot}
          {user && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FB8500] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-xs">
              {user.role === "FOUNDER" ? (
                <ShieldCheck className="h-3 w-3" />
              ) : (
                <UserCheck className="h-3 w-3" />
              )}
              <span>{user.role === "FOUNDER" ? "Founder" : "Operator"}</span>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
