"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  UserPlus,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Power,
  Trash2,
} from "lucide-react";
import { MobileHeader } from "@/components/mobile/mobile-header";
import { FounderBottomNav } from "@/components/mobile/bottom-nav";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/components/providers/auth-provider";

interface TeamUserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  operatorCode?: string | null;
  role: "FOUNDER" | "OPERATOR";
  isActive: boolean;
}

export default function FounderOperatorsPage() {
  const { logout } = useAuth();
  const [users, setUsers] = useState<TeamUserRow[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [confirmRemoveAll, setConfirmRemoveAll] = useState(false);
  const [removingAll, setRemovingAll] = useState(false);

  const loadUsers = useCallback(async () => {
    const res = await fetch("/api/users", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { users: TeamUserRow[] };
      setUsers(json.users);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/users", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<{ users: TeamUserRow[] }>) : null))
      .then((json) => {
        if (active && json) setUsers(json.users);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleCreateOperator = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone: phone || null, password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Could not create operator.");
        return;
      }
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setFeedback("Operator account created!");
      await loadUsers();
    } catch {
      setError("Network error while creating operator.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (userId: string, nextActive: boolean) => {
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, isActive: nextActive }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(json.error || "Could not update status.");
      return;
    }
    await loadUsers();
  };

  const handleRemoveOperator = async (userId: string) => {
    setError(null);
    setFeedback(null);
    setRemovingId(userId);
    try {
      const res = await fetch(`/api/users?userId=${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Could not remove operator.");
        return;
      }
      setConfirmRemoveId(null);
      setFeedback("Operator removed.");
      await loadUsers();
    } finally {
      setRemovingId(null);
    }
  };

  const handleRemoveAllOperators = async () => {
    setError(null);
    setFeedback(null);
    setRemovingAll(true);
    try {
      const res = await fetch("/api/users?all=true", { method: "DELETE" });
      const json = (await res.json()) as { error?: string; removedCount?: number };
      if (!res.ok) {
        setError(json.error || "Could not remove operators.");
        return;
      }
      setConfirmRemoveAll(false);
      setFeedback(`Removed ${json.removedCount ?? 0} operator(s).`);
      await loadUsers();
    } finally {
      setRemovingAll(false);
    }
  };

  const operators = users.filter((u) => u.role === "OPERATOR");
  const activeOpCount = operators.filter((u) => u.isActive).length;

  return (
    <div className="flex min-h-dvh flex-col bg-[#FEFAE0]">
      <MobileHeader
        title="Team & Operators"
        subtitle={`${activeOpCount}/5 Active Operators`}
        backHref="/founder/dashboard"
      />

      <main className="flex-1 space-y-4 px-4 pt-4 pb-safe">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Create Operator Form */}
        <Card className="p-4">
          <form onSubmit={handleCreateOperator} className="space-y-3">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#FB8500]" />
              <CardTitle className="text-sm">
                Add Operator ({activeOpCount}/5 Active)
              </CardTitle>
            </div>

            <input
              type="text"
              required
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
            />
            <input
              type="tel"
              placeholder="Phone Number (optional)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Initial Password (min 8 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              disabled={submitting || activeOpCount >= 5}
            >
              {submitting
                ? "Creating..."
                : activeOpCount >= 5
                  ? "5 Active Operator Limit Reached"
                  : "Create Operator Account"}
            </Button>
          </form>
        </Card>

        {/* Operator List */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#5C6B73]">
              Operators ({operators.length})
            </h2>

            {operators.length > 0 && (
              <div>
                {!confirmRemoveAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveAll(true)}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove All Operators ({operators.length})</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-1.5 text-xs">
                    <span className="font-bold text-red-800">
                      Remove ALL {operators.length} operators?
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveAll(false)}
                      className="font-semibold text-[#5C6B73]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={removingAll}
                      onClick={handleRemoveAllOperators}
                      className="rounded-lg bg-red-600 px-2.5 py-1 font-bold text-white"
                    >
                      {removingAll ? "Removing..." : "Yes, Remove All"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {operators.length === 0 ? (
            <Card className="p-5 text-center text-xs text-[#5C6B73]">
              No operators in the team. Add one above when needed.
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {operators.map((op) => (
                <Card
                  key={op.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#1D2930]">
                      {op.name}
                    </p>
                    <p className="truncate text-[11px] text-[#5C6B73]">
                      {op.email} {op.phone ? `· ${op.phone}` : ""}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {op.operatorCode && (
                        <Badge variant="primary">{op.operatorCode}</Badge>
                      )}
                      <Badge variant={op.isActive ? "success" : "danger"}>
                        {op.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant={op.isActive ? "outline" : "success"}
                      onClick={() => toggleActive(op.id, !op.isActive)}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {op.isActive ? "Deactivate" : "Activate"}
                    </Button>

                    {confirmRemoveId === op.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(null)}
                          className="text-[11px] font-semibold text-[#5C6B73] px-1.5"
                        >
                          Cancel
                        </button>
                        <Button
                          type="button"
                          size="sm"
                          variant="danger"
                          disabled={removingId === op.id}
                          onClick={() => handleRemoveOperator(op.id)}
                        >
                          {removingId === op.id ? "..." : "Confirm"}
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        onClick={() => setConfirmRemoveId(op.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        <Button
          type="button"
          variant="danger"
          className="w-full"
          onClick={logout}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </main>

      <FounderBottomNav />
    </div>
  );
}
