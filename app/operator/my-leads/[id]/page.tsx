"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Phone,
  Globe,
  MapPin,
  Check,
  X,
  CheckCircle2,
  Clock,
  AlertTriangle,
  AlertCircle,
  Sparkles,
  Trash2,
  Pencil,
  Search,
  RefreshCw,
} from "lucide-react";
import { InstagramIcon, FacebookIcon } from "@/components/ui/social-icons";
import {
  AIAnalysisDTO,
  AIAnalysisPanel,
} from "@/components/leads/ai-analysis-panel";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { OperatorBottomNav } from "@/components/mobile/bottom-nav";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LeadStatusBadge, VerificationBadge } from "@/components/ui/badge";
import { useAuth } from "@/components/providers/auth-provider";
import {
  CALL_STATUS_LABELS,
  CALL_STATUS_VALUES,
  CallStatusEnum,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_VALUES,
  LeadDTO,
  LeadStatusEnum,
} from "@/types";
import { cn, formatDateShort } from "@/lib/utils";

type DetailTab = "details" | "ai" | "call" | "review";

interface LeadDetailPayload {
  lead: LeadDTO;
  callHistory: {
    id: string;
    operatorName: string;
    callStatus: CallStatusEnum;
    callNotes: string | null;
    calledAt: string;
  }[];
  statusHistory: {
    id: string;
    previousStatus: string;
    newStatus: string;
    changedByName: string;
    changeReason: string | null;
    changedAt: string;
  }[];
  socialReviews: {
    id: string;
    platform: "INSTAGRAM" | "FACEBOOK";
    submittedUrl: string | null;
    verificationStatus: string;
    reviewNotes: string | null;
  }[];
  onlinePresenceReviews: {
    id: string;
    googleMapsUrl: string | null;
    websitePresence: string;
    businessProfileStatus: string;
    reviewNotes: string | null;
  }[];
}

function BusinessDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as DetailTab) || "details";
  const { user } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Edit business name / info state
  const [editingInfo, setEditingInfo] = useState(false);
  const [editBusinessName, setEditBusinessName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editCity, setEditCity] = useState("");
  const [savingInfo, setSavingInfo] = useState(false);
  const [verifyingSite, setVerifyingSite] = useState(false);
  const [quickWebsite, setQuickWebsite] = useState("");
  const [quickMaps, setQuickMaps] = useState("");
  const [savingQuickLinks, setSavingQuickLinks] = useState(false);

  const [detail, setDetail] = useState<LeadDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<DetailTab>(
    initialTab === "call" || initialTab === "review" || initialTab === "ai"
      ? initialTab
      : "details"
  );
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisDTO | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);

  // Call Update form state
  const [callStatus, setCallStatus] = useState<CallStatusEnum>("ANSWERED");
  const [newLeadStatus, setNewLeadStatus] =
    useState<LeadStatusEnum>("INTERESTED");
  const [callNotes, setCallNotes] = useState("");
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");
  const [savingCall, setSavingCall] = useState(false);
  const [callFeedback, setCallFeedback] = useState<string | null>(null);

  // Social & Presence Review form state
  const [igUrl, setIgUrl] = useState("");
  const [fbUrl, setFbUrl] = useState("");
  const [mapsUrl, setMapsUrl] = useState("");
  const [websitePresence, setWebsitePresence] = useState<
    "GOOD" | "NEEDS_IMPROVEMENT" | "BROKEN" | "NO_WEBSITE"
  >("NO_WEBSITE");
  const [businessProfileStatus, setBusinessProfileStatus] = useState<
    "VERIFIED" | "UNCLAIMED" | "NOT_FOUND" | "NEEDS_UPDATE"
  >("VERIFIED");
  const [reviewNotes, setReviewNotes] = useState("");
  const [savingReview, setSavingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    try {
      const res = await fetch(`/api/leads/${params.id}`, { cache: "no-store" });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        setLoadError(json.error || "Unable to load lead details.");
        return;
      }
      const json = (await res.json()) as LeadDetailPayload;
      setDetail(json);
      setNewLeadStatus(json.lead.leadStatus);
      setEditBusinessName(json.lead.businessName || "");
      setEditCategory(json.lead.businessCategory || "");
      setEditCity(json.lead.city || "");
      setIgUrl(json.lead.instagramUrl || "");
      setFbUrl(json.lead.facebookUrl || "");
      setMapsUrl(json.lead.googleMapsUrl || "");
      if (json.onlinePresenceReviews[0]) {
        const latest = json.onlinePresenceReviews[0];
        setWebsitePresence(
          latest.websitePresence as typeof websitePresence
        );
        setBusinessProfileStatus(
          latest.businessProfileStatus as typeof businessProfileStatus
        );
        setReviewNotes(latest.reviewNotes || "");
      }
    } catch {
      setLoadError("Network error while loading lead.");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    let active = true;
    fetch(`/api/leads/${params.id}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const json = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(json.error || "Unable to load lead details.");
        }
        return (await res.json()) as LeadDetailPayload;
      })
      .then((json) => {
        if (!active) return;
        setDetail(json);
        setNewLeadStatus(json.lead.leadStatus);
        setEditBusinessName(json.lead.businessName || "");
        setEditCategory(json.lead.businessCategory || "");
        setEditCity(json.lead.city || "");
        setIgUrl(json.lead.instagramUrl || "");
        setFbUrl(json.lead.facebookUrl || "");
        setMapsUrl(json.lead.googleMapsUrl || "");
        if (json.onlinePresenceReviews[0]) {
          const latest = json.onlinePresenceReviews[0];
          setWebsitePresence(latest.websitePresence as typeof websitePresence);
          setBusinessProfileStatus(latest.businessProfileStatus as typeof businessProfileStatus);
          setReviewNotes(latest.reviewNotes || "");
        }
      })
      .catch((err: Error) => {
        if (active) setLoadError(err.message || "Network error while loading lead.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  useEffect(() => {
    let active = true;
    fetch(`/api/leads/${params.id}/ai-analysis`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ analysis?: AIAnalysisDTO | null }>) : null))
      .then((json) => {
        if (active && json?.analysis) setAiAnalysis(json.analysis);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [params.id]);

  const handleRunAIAnalysis = async (force = false) => {
    setActiveTab("ai");
    if (aiAnalysis && !force) return;
    setAnalyzingAi(true);
    try {
      const res = await fetch(`/api/leads/${params.id}/ai-analysis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force }),
      });
      if (res.ok) {
        const json = (await res.json()) as { analysis?: AIAnalysisDTO };
        if (json.analysis) setAiAnalysis(json.analysis);
      }
    } finally {
      setAnalyzingAi(false);
    }
  };

  const handleSaveBusinessInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBusinessName.trim()) return;
    setSavingInfo(true);
    try {
      const res = await fetch(`/api/leads/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: editBusinessName.trim(),
          businessCategory: editCategory.trim(),
          city: editCity.trim(),
        }),
      });
      if (res.ok) {
        setEditingInfo(false);
        await loadDetail();
      }
    } finally {
      setSavingInfo(false);
    }
  };

  const handleVerifyWebsite = async () => {
    setVerifyingSite(true);
    try {
      await fetch("/api/leads/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: params.id, mode: "verify_website" }),
      });
      await loadDetail();
    } finally {
      setVerifyingSite(false);
    }
  };

  const handleSaveQuickLink = async (field: "websiteUrl" | "googleMapsUrl", value: string) => {
    if (!value.trim()) return;
    setSavingQuickLinks(true);
    try {
      const res = await fetch(`/api/leads/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value.trim() }),
      });
      if (res.ok) {
        if (field === "websiteUrl") setQuickWebsite("");
        if (field === "googleMapsUrl") setQuickMaps("");
        await loadDetail();
      }
    } finally {
      setSavingQuickLinks(false);
    }
  };

  const handleDeleteLead = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/leads/${params.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push(
          user?.role === "FOUNDER" ? "/founder/leads" : "/operator/my-leads"
        );
      }
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#FEFAE0] text-sm font-semibold text-[#264653]">
        Loading lead from D1...
      </div>
    );
  }

  if (loadError || !detail) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
        <MobileHeader
          title="Lead Access"
          backHref={
            user?.role === "FOUNDER" ? "/founder/leads" : "/operator/my-leads"
          }
        />
        <main className="p-4">
          <Card className="p-6 text-center space-y-3">
            <AlertCircle className="mx-auto h-8 w-8 text-red-600" />
            <p className="text-sm font-bold text-[#1D2930]">
              {loadError || "Lead not found."}
            </p>
            <Link
              href={
                user?.role === "FOUNDER"
                  ? "/founder/leads"
                  : "/operator/my-leads"
              }
              className="block"
            >
              <Button variant="primary" className="w-full">
                Back to Leads
              </Button>
            </Link>
          </Card>
        </main>
        <OperatorBottomNav />
      </div>
    );
  }

  const { lead } = detail;

  const handleSaveCall = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCall(true);
    setCallFeedback(null);
    try {
      const res = await fetch(`/api/leads/${lead.id}/calls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callStatus,
          newLeadStatus,
          callNotes: callNotes || null,
          nextFollowUpDate: nextFollowUpDate || null,
        }),
      });
      if (res.ok) {
        setCallNotes("");
        setCallFeedback("Call activity permanently saved to D1!");
        await loadDetail();
      }
    } finally {
      setSavingCall(false);
    }
  };

  const handleSubmitSocial = async (
    platform: "INSTAGRAM" | "FACEBOOK",
    url: string,
    exists: boolean
  ) => {
    await fetch(`/api/leads/${lead.id}/social-reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platform,
        submittedUrl: url || null,
        exists,
        reviewNotes: reviewNotes || null,
      }),
    });
    await loadDetail();
  };

  const handleModerateSocial = async (
    reviewId: string,
    verificationStatus: "APPROVED" | "REJECTED"
  ) => {
    await fetch(`/api/leads/${lead.id}/social-reviews`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewId, verificationStatus }),
    });
    await loadDetail();
  };

  const handleSavePresence = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingReview(true);
    setReviewFeedback(null);
    try {
      const res = await fetch(`/api/leads/${lead.id}/presence-review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          googleMapsUrl: mapsUrl || null,
          websitePresence,
          businessProfileStatus,
          reviewNotes: reviewNotes || null,
        }),
      });
      if (res.ok) {
        setReviewFeedback("Online presence review saved to D1!");
        await loadDetail();
      }
    } finally {
      setSavingReview(false);
    }
  };

  const latestIg = detail.socialReviews.find((s) => s.platform === "INSTAGRAM");
  const latestFb = detail.socialReviews.find((s) => s.platform === "FACEBOOK");

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title={lead.businessName}
        subtitle={`${lead.businessCategory} · ${lead.city}`}
        backHref={
          user?.role === "FOUNDER" ? "/founder/leads" : "/operator/my-leads"
        }
      />

      <main className="flex-1 space-y-3.5 px-4 pt-3.5 pb-safe">
        <Card className="p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-[#1D2930]">{lead.phone}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <LeadStatusBadge status={lead.leadStatus} />
                {!lead.websiteUrl && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                    NO WEBSITE
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditingInfo((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#264653]/20 bg-white px-2.5 py-1.5 text-xs font-bold text-[#264653]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{editingInfo ? "Close" : "Edit Name"}</span>
            </button>
          </div>

          {editingInfo && (
            <form
              onSubmit={handleSaveBusinessInfo}
              className="space-y-2.5 rounded-xl border border-[#264653]/15 bg-[#FEFAE0]/70 p-3"
            >
              <input
                type="text"
                required
                placeholder="Business Name"
                value={editBusinessName}
                onChange={(e) => setEditBusinessName(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#264653]/20 bg-white px-3 text-sm font-semibold"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Category (optional)"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#264653]/20 bg-white px-2.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Location (optional)"
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#264653]/20 bg-white px-2.5 text-xs"
                />
              </div>
              <Button
                type="submit"
                size="sm"
                variant="secondary"
                className="w-full"
                disabled={savingInfo}
              >
                {savingInfo ? "Saving..." : "Save Business Name"}
              </Button>
            </form>
          )}

          <div className="flex items-center gap-2">
            <a
              href={`tel:${lead.phone.replace(/\s+/g, "")}`}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#FB8500] px-4 py-2.5 text-sm font-bold text-white shadow-xs"
            >
              <Phone className="h-4 w-4" />
              <span>Call Business</span>
            </a>

            {lead.googleMapsUrl && (
              <a
                href={lead.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#264653]/20 bg-white px-3.5 py-2.5 text-xs font-bold text-[#264653]"
              >
                <MapPin className="h-4 w-4 text-[#FB8500]" />
                <span>Open Maps</span>
              </a>
            )}
          </div>

          <Button
            type="button"
            variant="primary"
            className="w-full"
            disabled={analyzingAi}
            onClick={() => handleRunAIAnalysis(false)}
          >
            <Sparkles className="h-4 w-4 text-[#FB8500]" />
            <span>
              {analyzingAi
                ? "Analysing with AI..."
                : aiAnalysis
                  ? "View AI Analysis & Calling Tips"
                  : "Analyse with AI"}
            </span>
          </Button>

          {(user?.role === "FOUNDER" || user?.role === "OPERATOR") && (
            <div className="pt-1">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Lead</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 p-2">
                  <span className="flex-1 text-[11px] font-bold text-red-800">
                    Delete permanently?
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirmDelete(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    disabled={deleting}
                    onClick={handleDeleteLead}
                  >
                    {deleting ? "..." : "Delete"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>

        <div className="grid grid-cols-4 gap-1 rounded-2xl border border-[#264653]/12 bg-white p-1">
          {(
            [
              { key: "details", label: "Details" },
              { key: "ai", label: "AI & Tips" },
              { key: "call", label: "Call Update" },
              { key: "review", label: "Presence" },
            ] as { key: DetailTab; label: string }[]
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={cn(
                "min-h-[40px] rounded-xl text-xs font-bold transition-colors",
                activeTab === t.key
                  ? "bg-[#264653] text-white shadow-xs"
                  : "text-[#5C6B73] hover:text-[#1D2930]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: DETAILS */}
        {activeTab === "details" && (
          <div className="space-y-3">
            {/* WEBSITE SEARCH & VERIFICATION */}
            <Card className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-[#264653]" />
                  <CardTitle className="text-sm">Website Search</CardTitle>
                </div>
                <VerificationBadge status={lead.websiteStatus} />
              </div>

              {lead.websiteUrl ? (
                <div className="space-y-2">
                  <a
                    href={lead.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#264653]/20 bg-[#FEFAE0]/60 text-xs font-bold text-[#264653]"
                  >
                    <Globe className="h-4 w-4" />
                    <span>Open Website</span>
                  </a>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={verifyingSite}
                      onClick={handleVerifyWebsite}
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${verifyingSite ? "animate-spin" : ""}`}
                      />
                      <span>{verifyingSite ? "Checking..." : "Verify Live"}</span>
                    </Button>
                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(`${lead.businessName} ${lead.city || ""} website`.trim())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border border-[#264653]/20 bg-white px-3 text-xs font-semibold text-[#1D2930]"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>Search Google</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>NO WEBSITE FOUND</span>
                  </div>
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(`${lead.businessName} ${lead.city || ""} website`.trim())}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#264653]/20 bg-white text-xs font-bold text-[#264653]"
                  >
                    <Search className="h-4 w-4 text-[#FB8500]" />
                    <span>Search Website on Google</span>
                  </a>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="url"
                      placeholder="Paste found website URL..."
                      value={quickWebsite}
                      onChange={(e) => setQuickWebsite(e.target.value)}
                      className="h-10 flex-1 rounded-xl border border-[#264653]/20 bg-white px-3 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={savingQuickLinks || !quickWebsite.trim()}
                      onClick={() => handleSaveQuickLink("websiteUrl", quickWebsite)}
                    >
                      Save
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            {/* GOOGLE BUSINESS PROFILE (MAPS LINK) */}
            <Card className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#FB8500]" />
                  <CardTitle className="text-sm">
                    Google Business Profile
                  </CardTitle>
                </div>
                <VerificationBadge
                  status={lead.googleMapsUrl ? "FOUND" : "NOT_FOUND"}
                />
              </div>

              {lead.googleMapsUrl ? (
                <div className="space-y-2">
                  <a
                    href={lead.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#264653] text-xs font-bold text-white"
                  >
                    <MapPin className="h-4 w-4 text-[#FB8500]" />
                    <span>Open Google Business Profile</span>
                  </a>
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(`${lead.businessName} ${lead.city || ""}`.trim())}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#264653]/20 bg-white text-xs font-semibold text-[#264653]"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>Search Business Profile on Google</span>
                  </a>
                </div>
              ) : (
                <div className="space-y-2">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lead.businessName} ${lead.city || ""} ${lead.phone}`.trim())}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#264653]/20 bg-white text-xs font-bold text-[#264653]"
                  >
                    <MapPin className="h-4 w-4 text-[#FB8500]" />
                    <span>Search Google Business Profile on Maps</span>
                  </a>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="url"
                      placeholder="Paste Google Maps link..."
                      value={quickMaps}
                      onChange={(e) => setQuickMaps(e.target.value)}
                      className="h-10 flex-1 rounded-xl border border-[#264653]/20 bg-white px-3 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={savingQuickLinks || !quickMaps.trim()}
                      onClick={() => handleSaveQuickLink("googleMapsUrl", quickMaps)}
                    >
                      Save
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            {/* INSTAGRAM */}
            <Card className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <InstagramIcon className="h-4 w-4 text-[#FB8500]" />
                  <CardTitle className="text-sm">Instagram</CardTitle>
                </div>
                <VerificationBadge
                  status={
                    latestIg?.verificationStatus ||
                    (lead.instagramUrl ? "PENDING" : "NOT_FOUND")
                  }
                />
              </div>

              {lead.instagramUrl && (
                <a
                  href={lead.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#264653]/20 bg-[#FEFAE0]/60 text-xs font-bold text-[#264653]"
                >
                  <InstagramIcon className="h-4 w-4" />
                  <span>Open Instagram</span>
                </a>
              )}

              {user?.role === "FOUNDER" && latestIg && (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="success"
                    onClick={() => handleModerateSocial(latestIg.id, "APPROVED")}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => handleModerateSocial(latestIg.id, "REJECTED")}
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </Button>
                </div>
              )}
            </Card>

            {/* FACEBOOK */}
            <Card className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FacebookIcon className="h-4 w-4 text-[#264653]" />
                  <CardTitle className="text-sm">Facebook</CardTitle>
                </div>
                <VerificationBadge
                  status={
                    latestFb?.verificationStatus ||
                    (lead.facebookUrl ? "PENDING" : "NOT_FOUND")
                  }
                />
              </div>

              {lead.facebookUrl && (
                <a
                  href={lead.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#264653]/20 bg-[#FEFAE0]/60 text-xs font-bold text-[#264653]"
                >
                  <FacebookIcon className="h-4 w-4" />
                  <span>Open Facebook</span>
                </a>
              )}

              {user?.role === "FOUNDER" && latestFb && (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="success"
                    onClick={() => handleModerateSocial(latestFb.id, "APPROVED")}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => handleModerateSocial(latestFb.id, "REJECTED")}
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </Button>
                </div>
              )}
            </Card>

            {/* CALL HISTORY */}
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">
                  Call History ({detail.callHistory.length})
                </CardTitle>
                <button
                  type="button"
                  onClick={() => setActiveTab("call")}
                  className="text-xs font-bold text-[#FB8500]"
                >
                  + Log Call
                </button>
              </div>
              {detail.callHistory.length === 0 ? (
                <p className="text-xs text-[#5C6B73]">
                  No calls recorded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {detail.callHistory.map((call) => (
                    <div
                      key={call.id}
                      className="rounded-xl border border-[#264653]/10 bg-[#FEFAE0]/60 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#264653]">
                          {CALL_STATUS_LABELS[call.callStatus]} ·{" "}
                          {call.operatorName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#5C6B73]">
                          <Clock className="h-3 w-3" />
                          {formatDateShort(call.calledAt)}
                        </span>
                      </div>
                      {call.callNotes && (
                        <p className="text-xs text-[#1D2930]">
                          {call.callNotes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {/* TAB 2: AI ANALYSIS & CALLING TIPS */}
        {activeTab === "ai" && (
          <AIAnalysisPanel
            analysis={aiAnalysis}
            analyzing={analyzingAi}
            phone={lead.phone}
            onRunAnalysis={handleRunAIAnalysis}
          />
        )}

        {/* TAB 3: CALL UPDATE */}
        {activeTab === "call" && (
          <Card className="p-4">
            <form onSubmit={handleSaveCall} className="space-y-4">
              <CardTitle>Record Call Update</CardTitle>

              {callFeedback && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{callFeedback}</span>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#1D2930]">
                  Call Outcome
                </label>
                <div className="flex flex-wrap gap-2">
                  {CALL_STATUS_VALUES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCallStatus(item)}
                      className={cn(
                        "min-h-[40px] rounded-xl px-3 py-2 text-xs font-semibold transition-colors",
                        callStatus === item
                          ? "bg-[#264653] text-white"
                          : "border border-[#264653]/20 bg-white text-[#1D2930]"
                      )}
                    >
                      {CALL_STATUS_LABELS[item]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#1D2930]">
                  Lead Status
                </label>
                <div className="flex flex-wrap gap-2">
                  {LEAD_STATUS_VALUES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setNewLeadStatus(st)}
                      className={cn(
                        "min-h-[36px] rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
                        newLeadStatus === st
                          ? "bg-[#FB8500] text-white"
                          : "border border-[#264653]/20 bg-white text-[#1D2930]"
                      )}
                    >
                      {LEAD_STATUS_LABELS[st]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="next-followup"
                  className="block text-xs font-bold text-[#1D2930]"
                >
                  Next Follow-up Date
                </label>
                <input
                  id="next-followup"
                  type="date"
                  value={nextFollowUpDate}
                  onChange={(e) => setNextFollowUpDate(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm text-[#1D2930]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="call-notes"
                  className="block text-xs font-bold text-[#1D2930]"
                >
                  Call Notes
                </label>
                <textarea
                  id="call-notes"
                  rows={3}
                  value={callNotes}
                  onChange={(e) => setCallNotes(e.target.value)}
                  placeholder="Record what was discussed..."
                  className="w-full rounded-xl border border-[#264653]/20 bg-white p-3 text-sm text-[#1D2930]"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={savingCall}
              >
                {savingCall ? "Saving..." : "Save Call Record"}
              </Button>
            </form>
          </Card>
        )}

        {/* TAB 3: PRESENCE & SOCIAL REVIEW */}
        {activeTab === "review" && (
          <div className="space-y-3">
            <Card className="p-4 space-y-3">
              <CardTitle className="text-sm">
                Submit Social Profiles for Founder Review
              </CardTitle>
              <div className="space-y-2">
                <input
                  type="text"
                  inputMode="url"
                  placeholder="Instagram profile URL (optional)"
                  value={igUrl}
                  onChange={(e) => setIgUrl(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => handleSubmitSocial("INSTAGRAM", igUrl, true)}
                  >
                    Submit IG URL
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleSubmitSocial("INSTAGRAM", "", false)}
                  >
                    Mark IG Not Found
                  </Button>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#264653]/10">
                <input
                  type="text"
                  inputMode="url"
                  placeholder="Facebook page URL (optional)"
                  value={fbUrl}
                  onChange={(e) => setFbUrl(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => handleSubmitSocial("FACEBOOK", fbUrl, true)}
                  >
                    Submit FB URL
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleSubmitSocial("FACEBOOK", "", false)}
                  >
                    Mark FB Not Found
                  </Button>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <form onSubmit={handleSavePresence} className="space-y-3.5">
                <CardTitle className="text-sm">
                  Google Business Profile & Website Check
                </CardTitle>

                {reviewFeedback && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{reviewFeedback}</span>
                  </div>
                )}

                <input
                  type="text"
                  inputMode="url"
                  placeholder="Google Maps URL (optional)"
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-xs"
                />

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#1D2930]">
                    Website Presence
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        "GOOD",
                        "NEEDS_IMPROVEMENT",
                        "BROKEN",
                        "NO_WEBSITE",
                      ] as const
                    ).map((wp) => (
                      <button
                        key={wp}
                        type="button"
                        onClick={() => setWebsitePresence(wp)}
                        className={cn(
                          "min-h-[38px] rounded-xl px-2 text-[11px] font-semibold",
                          websitePresence === wp
                            ? "bg-[#264653] text-white"
                            : "border border-[#264653]/20 bg-white text-[#1D2930]"
                        )}
                      >
                        {wp.replace(/_/g, " ")}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#1D2930]">
                    Google Business Profile
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        "VERIFIED",
                        "UNCLAIMED",
                        "NOT_FOUND",
                        "NEEDS_UPDATE",
                      ] as const
                    ).map((bp) => (
                      <button
                        key={bp}
                        type="button"
                        onClick={() => setBusinessProfileStatus(bp)}
                        className={cn(
                          "min-h-[38px] rounded-xl px-2 text-[11px] font-semibold",
                          businessProfileStatus === bp
                            ? "bg-[#FB8500] text-white"
                            : "border border-[#264653]/20 bg-white text-[#1D2930]"
                        )}
                      >
                        {bp.replace(/_/g, " ")}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={2}
                  placeholder="Presence review notes..."
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full rounded-xl border border-[#264653]/20 bg-white p-3 text-xs"
                />

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full"
                  disabled={savingReview}
                >
                  {savingReview ? "Saving..." : "Save Presence Review"}
                </Button>
              </form>
            </Card>
          </div>
        )}
      </main>

      <OperatorBottomNav />
    </div>
  );
}

export default function BusinessDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#FEFAE0] text-sm font-semibold text-[#264653]">
          Loading business details...
        </div>
      }
    >
      <BusinessDetailContent />
    </Suspense>
  );
}
