import * as React from "react";
import { cn } from "@/lib/utils";
import { LEAD_STATUS_LABELS, LeadStatusEnum } from "@/types";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "primary"
    | "secondary"
    | "success"
    | "warning"
    | "danger"
    | "muted";
}

const VARIANT_CLASSES: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-[#264653]/10 text-[#264653]",
  primary: "bg-[#264653] text-white",
  secondary: "bg-[#FB8500]/15 text-[#c86600] border border-[#FB8500]/30",
  success: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border border-amber-200",
  danger: "bg-red-50 text-red-700 border border-red-200",
  muted: "bg-slate-100 text-slate-600 border border-slate-200",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-tight whitespace-nowrap",
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    />
  );
}

export function LeadStatusBadge({ status }: { status: LeadStatusEnum | string }) {
  const map: Record<string, BadgeProps["variant"]> = {
    NEW: "default",
    NOT_CALLED: "muted",
    CALL_NOT_ANSWERED: "warning",
    INTERESTED: "secondary",
    MEETING_SCHEDULED: "primary",
    FOLLOW_UP: "warning",
    NOT_INTERESTED: "danger",
    NO_WEBSITE: "danger",
    HAS_WEBSITE: "success",
    BROKEN_WEBSITE: "warning",
    SOCIAL_MEDIA_ONLY: "secondary",
    CONVERTED: "success",
    INVALID_LEAD: "muted",
  };
  const label =
    LEAD_STATUS_LABELS[status as LeadStatusEnum] ?? status.replace(/_/g, " ");
  return <Badge variant={map[status] ?? "default"}>{label}</Badge>;
}

export function VerificationBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  const map: Record<string, BadgeProps["variant"]> = {
    FOUND: "success",
    APPROVED: "success",
    NOT_FOUND: "danger",
    REJECTED: "danger",
    MULTIPLE_MATCHES: "warning",
    NEEDS_REVIEW: "warning",
    PENDING: "warning",
    SEARCH_FAILED: "danger",
    NOT_SEARCHED: "muted",
  };
  const label = status.replace(/_/g, " ");
  return <Badge variant={map[normalized] ?? "muted"}>{label}</Badge>;
}
