"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  UserPlus,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Power,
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
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#5C6B73]">
            Operators ({operators.length})
          </h2>
          {operators.map((op) => (
            <Card key={op.id} className="p-3.5 flex items-center justify-between gap-2">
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
              <Button
                type="button"
                size="sm"
                variant={op.isActive ? "outline" : "success"}
                onClick={() => toggleActive(op.id, !op.isActive)}
              >
                <Power className="h-3.5 w-3.5" />
                {op.isActive ? "Deactivate" : "Activate"}
              </Button>
            </Card>
          ))}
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
