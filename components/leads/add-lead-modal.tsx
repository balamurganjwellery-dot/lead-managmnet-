"use client";

import React, { useEffect, useState } from "react";
import { X, Plus, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OperatorOption {
  id: string;
  name: string;
  role: "FOUNDER" | "OPERATOR";
  isActive: boolean;
}

interface AddLeadModalProps {
  open: boolean;
  isFounder?: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function AddLeadModal({
  open,
  isFounder = false,
  onClose,
  onCreated,
}: AddLeadModalProps) {
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [businessCategory, setBusinessCategory] = useState("");
  const [city, setCity] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [googleMapsUrl, setGoogleMapsUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [facebookUrl, setFacebookUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [assignToOperatorId, setAssignToOperatorId] = useState("");
  const [operators, setOperators] = useState<OperatorOption[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !isFounder) return;
    let active = true;
    fetch("/api/users", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ users?: OperatorOption[] }>) : null))
      .then((json) => {
        if (active && json?.users) {
          setOperators(
            json.users.filter((u) => u.role === "OPERATOR" && u.isActive)
          );
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, isFounder]);

  if (!open) return null;

  const resetForm = () => {
    setBusinessName("");
    setPhone("");
    setBusinessCategory("");
    setCity("");
    setOwnerName("");
    setWebsiteUrl("");
    setGoogleMapsUrl("");
    setInstagramUrl("");
    setFacebookUrl("");
    setNotes("");
    setAssignToOperatorId("");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          phone,
          businessCategory,
          city,
          ownerName: ownerName || null,
          websiteUrl: websiteUrl || null,
          googleMapsUrl: googleMapsUrl || null,
          instagramUrl: instagramUrl || null,
          facebookUrl: facebookUrl || null,
          notes: notes || null,
          assignToOperatorId: assignToOperatorId || null,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Could not add lead.");
        return;
      }
      resetForm();
      onCreated();
      onClose();
    } catch {
      setError("Network error while saving lead.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add New Lead"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-[430px] max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-[#FEFAE0] p-4 pb-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-[#264653]/12">
          <div>
            <h2 className="text-base font-extrabold text-[#1D2930]">
              Add Manual Lead
            </h2>
            <p className="text-[11px] text-[#5C6B73]">
              {isFounder
                ? "Add a business lead to the database"
                : "Lead will be auto-assigned to you"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#1D2930] border border-[#264653]/15"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1D2930]">
              Business Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              placeholder="e.g. Sri Lakshmi Dental Care"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1D2930]">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              placeholder="e.g. +91 98451 12098"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1D2930]">
                Category *
              </label>
              <input
                type="text"
                required
                minLength={2}
                placeholder="e.g. Dental Clinic"
                value={businessCategory}
                onChange={(e) => setBusinessCategory(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1D2930]">
                Location / City *
              </label>
              <input
                type="text"
                required
                minLength={2}
                placeholder="e.g. Indiranagar"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
              />
            </div>
          </div>

          {isFounder && operators.length > 0 && (
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1D2930]">
                Assign to Operator (optional)
              </label>
              <select
                value={assignToOperatorId}
                onChange={(e) => setAssignToOperatorId(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
              >
                <option value="">Leave Unassigned</option>
                {operators.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1D2930]">
              Owner Name (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Dr. Ramesh"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1D2930]">
              Website URL (optional)
            </label>
            <input
              type="text"
              inputMode="url"
              placeholder="Optional — https://example.com"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1D2930]">
              Google Maps URL (optional)
            </label>
            <input
              type="text"
              inputMode="url"
              placeholder="Optional — https://maps.google.com/..."
              value={googleMapsUrl}
              onChange={(e) => setGoogleMapsUrl(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1D2930]">
                Instagram (optional)
              </label>
              <input
                type="text"
                inputMode="url"
                placeholder="Optional — URL or @handle"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-bold text-[#1D2930]">
                Facebook (optional)
              </label>
              <input
                type="text"
                inputMode="url"
                placeholder="Optional — URL or page"
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-[#1D2930]">
              Notes (optional)
            </label>
            <textarea
              rows={2}
              placeholder="Any initial remarks..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#264653]/20 bg-white p-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="w-full"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="secondary"
              disabled={submitting}
              className="w-full"
            >
              <Plus className="h-4 w-4" />
              {submitting ? "Saving..." : "Save Lead"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
