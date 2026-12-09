"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Briefcase,
  Sparkles,
  PhoneCall,
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  ListFilter,
  Rocket,
  FolderKanban,
  GitBranch,
  BarChart3,
  SearchCheck,
  Settings,
  CalendarClock,
  UserCircle,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/auth-provider";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
}

const OPERATOR_MOBILE_NAV: NavItem[] = [
  { href: "/operator/home", label: "Home", icon: Home },
  {
    href: "/operator/my-leads",
    label: "Leads",
    icon: Briefcase,
    matchPrefix: "/operator/my-leads",
  },
  {
    href: "/operator/ai-analysis",
    label: "AI Tips",
    icon: Sparkles,
    matchPrefix: "/operator/ai-analysis",
  },
  {
    href: "/operator/calls",
    label: "My Calls",
    icon: PhoneCall,
    matchPrefix: "/operator/calls",
  },
];

const OPERATOR_DESKTOP_NAV: NavItem[] = [
  { href: "/operator/home", label: "Home", icon: Home },
  {
    href: "/operator/my-leads",
    label: "My Leads",
    icon: Briefcase,
    matchPrefix: "/operator/my-leads",
  },
  {
    href: "/operator/follow-ups",
    label: "Follow-ups",
    icon: CalendarClock,
    matchPrefix: "/operator/follow-ups",
  },
  {
    href: "/operator/calls",
    label: "My Calls",
    icon: PhoneCall,
    matchPrefix: "/operator/calls",
  },
  {
    href: "/operator/ai-analysis",
    label: "AI Call Prep",
    icon: Sparkles,
    matchPrefix: "/operator/ai-analysis",
  },
  {
    href: "/operator/profile",
    label: "Profile",
    icon: UserCircle,
    matchPrefix: "/operator/profile",
  },
];

const FOUNDER_MOBILE_NAV: NavItem[] = [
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

const FOUNDER_DESKTOP_NAV: NavItem[] = [
  { href: "/founder/dashboard", label: "Dashboard", icon: LayoutDashboard },
  {
    href: "/founder/generate",
    label: "Generate Leads",
    icon: Rocket,
    matchPrefix: "/founder/generate",
  },
  {
    href: "/founder/leads",
    label: "All Leads",
    icon: ListFilter,
    matchPrefix: "/founder/leads",
  },
  {
    href: "/founder/campaigns",
    label: "Campaigns",
    icon: FolderKanban,
    matchPrefix: "/founder/campaigns",
  },
  {
    href: "/founder/assignment",
    label: "Assign Leads",
    icon: GitBranch,
    matchPrefix: "/founder/assignment",
  },
  {
    href: "/founder/operators",
    label: "Operators",
    icon: Users,
    matchPrefix: "/founder/operators",
  },
  {
    href: "/founder/reports",
    label: "Reports",
    icon: BarChart3,
    matchPrefix: "/founder/reports",
  },
  {
    href: "/founder/upload",
    label: "Excel Import/Export",
    icon: FileSpreadsheet,
    matchPrefix: "/founder/upload",
  },
  {
    href: "/founder/research",
    label: "Lead Research",
    icon: SearchCheck,
    matchPrefix: "/founder/research",
  },
  {
    href: "/founder/settings",
    label: "Settings",
    icon: Settings,
    matchPrefix: "/founder/settings",
  },
];

function NavShell({
  mobileItems,
  desktopItems,
  roleLabel,
}: {
  mobileItems: NavItem[];
  desktopItems: NavItem[];
  roleLabel: string;
}) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <>
      {/* Mobile Bottom Navigation (< 768px — untouched mobile responsive layout) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-[430px] border-t border-[#264653]/15 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div className="grid grid-cols-4">
          {mobileItems.map((item) => {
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

      {/* Desktop Left Sidebar (>= 768px) */}
      <aside
        data-desktop-sidebar="true"
        aria-label="Desktop Navigation"
        className="hidden md:flex fixed inset-y-0 left-0 z-40 w-64 flex-col border-r border-white/10 bg-[#264653] text-white"
      >
        <div className="border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FB8500] text-sm font-black text-white shadow-xs">
              ZNS
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-tight">
                ZNS Lead Tracker
              </p>
              <p className="truncate text-[11px] text-white/70">{roleLabel}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {desktopItems.map((item) => {
            const isActive = item.matchPrefix
              ? pathname.startsWith(item.matchPrefix)
              : pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                  isActive
                    ? "bg-[#FB8500] text-white shadow-xs"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-2.5">
          {user && (
            <div className="rounded-xl bg-white/10 px-3 py-2">
              <p className="truncate text-xs font-bold text-white">
                {user.name}
              </p>
              <p className="truncate text-[10px] text-white/70">
                {user.operatorCode || user.email}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-white hover:bg-white/15 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export function OperatorBottomNav() {
  return (
    <NavShell
      mobileItems={OPERATOR_MOBILE_NAV}
      desktopItems={OPERATOR_DESKTOP_NAV}
      roleLabel="Operator Workspace"
    />
  );
}

export function FounderBottomNav() {
  return (
    <NavShell
      mobileItems={FOUNDER_MOBILE_NAV}
      desktopItems={FOUNDER_DESKTOP_NAV}
      roleLabel="Founder Console"
    />
  );
}
