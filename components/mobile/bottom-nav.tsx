"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  CalendarClock,
  UserCircle,
  Users,
  FileSpreadsheet,
  ListFilter,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
}

const OPERATOR_NAV: NavItem[] = [
  { href: "/operator/home", label: "Home", icon: LayoutDashboard },
  {
    href: "/operator/my-leads",
    label: "My Leads",
    icon: Briefcase,
    matchPrefix: "/operator/my-leads",
  },
  { href: "/operator/follow-ups", label: "Follow-ups", icon: CalendarClock },
  { href: "/operator/profile", label: "Profile", icon: UserCircle },
];

const FOUNDER_NAV: NavItem[] = [
  { href: "/founder/dashboard", label: "Dashboard", icon: LayoutDashboard },
  {
    href: "/founder/leads",
    label: "All Leads",
    icon: ListFilter,
    matchPrefix: "/founder/leads",
  },
  { href: "/founder/upload", label: "Upload", icon: FileSpreadsheet },
  { href: "/founder/operators", label: "Operators", icon: Users },
];

function BottomNavBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-[430px] border-t border-[#264653]/15 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="grid grid-cols-4">
        {items.map((item) => {
          const isActive = item.matchPrefix
            ? pathname.startsWith(item.matchPrefix)
            : pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors",
                isActive
                  ? "text-[#FB8500]"
                  : "text-[#5C6B73] hover:text-[#264653]"
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5",
                  isActive ? "stroke-[2.4]" : "stroke-[1.9]"
                )}
              />
              <span className="truncate max-w-full">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function OperatorBottomNav() {
  return <BottomNavBar items={OPERATOR_NAV} />;
}

export function FounderBottomNav() {
  return <BottomNavBar items={FOUNDER_NAV} />;
}
