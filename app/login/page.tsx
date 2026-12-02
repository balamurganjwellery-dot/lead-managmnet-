"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/components/providers/auth-provider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setForgotNotice(false);

    if (!email.trim() || !password.trim()) {
      setError("Please enter both email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = (await res.json()) as {
        user?: { role: "FOUNDER" | "OPERATOR" };
        error?: string;
      };

      if (!res.ok || !data.user) {
        setError(data.error || "Invalid email or password.");
        return;
      }

      await refreshUser();
      if (data.user.role === "FOUNDER") {
        router.push("/founder/dashboard");
      } else {
        router.push("/operator/home");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col justify-between px-4 py-6 bg-[#FEFAE0]">
      <div className="space-y-5">
        {/* Brand Header */}
        <div className="pt-4 text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#264653] text-white shadow-md">
            <span className="text-xl font-extrabold tracking-tight">ZNS</span>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1D2930]">
              ZNS Lead Tracker
            </h1>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#FB8500]">
              Zen Nova Solutions
            </p>
            <p className="mt-0.5 text-xs text-[#5C6B73]">
              &ldquo;We Give Vision to Your Brand&rdquo;
            </p>
          </div>
        </div>

        {/* Login Form Card */}
        <Card className="p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#1D2930]">Team Sign In</h2>
            <p className="text-xs text-[#5C6B73]">
              Sign in with your Zen Nova Solutions account
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {forgotNotice && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Please contact a Founder to reset or reissue your account
              credentials.
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-[#1D2930]"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B73]" />
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="name@zennovasolutions.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#264653]/20 bg-white pl-10 pr-3 text-sm text-[#1D2930] placeholder:text-[#5C6B73]/60 focus:border-[#264653] focus:outline-none focus:ring-2 focus:ring-[#264653]/20"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-[#1D2930]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setForgotNotice(true)}
                  className="text-xs font-semibold text-[#FB8500] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B73]" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#264653]/20 bg-white pl-10 pr-11 text-sm text-[#1D2930] placeholder:text-[#5C6B73]/60 focus:border-[#264653] focus:outline-none focus:ring-2 focus:ring-[#264653]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#5C6B73] hover:bg-slate-100"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing in..." : "Login"}
            </Button>
          </form>
        </Card>
      </div>

      <p className="pt-6 text-center text-[11px] text-[#5C6B73]">
        Zen Nova Solutions · Android-First Lead Operations
      </p>
    </main>
  );
}
