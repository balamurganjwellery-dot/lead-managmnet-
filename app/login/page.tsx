"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/components/providers/auth-provider";

type LoginView = "welcome" | "founder" | "operator" | "forgot-id" | "greeting";

interface AuthenticatedPreview {
  name: string;
  role: "FOUNDER" | "OPERATOR";
  operatorCode?: string | null;
  trustedDevice?: boolean;
}

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [view, setView] = useState<LoginView>("welcome");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Founder state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submittingFounder, setSubmittingFounder] = useState(false);

  // Operator OTP state
  const [operatorCode, setOperatorCode] = useState("");
  const [operatorPhone, setOperatorPhone] = useState("");
  const [otpStep, setOtpStep] = useState<"request" | "verify">("request");
  const [otpCode, setOtpCode] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [trustDevice, setTrustDevice] = useState(true);
  const [submittingOp, setSubmittingOp] = useState(false);

  // Forgot Operator ID state
  const [forgotName, setForgotName] = useState("");
  const [forgotPhone, setForgotPhone] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotStep, setForgotStep] = useState<"identity" | "otp" | "found">(
    "identity"
  );
  const [recoveredCode, setRecoveredCode] = useState("");
  const [submittingForgot, setSubmittingForgot] = useState(false);

  // Personalized welcome state
  const [signedInUser, setSignedInUser] = useState<AuthenticatedPreview | null>(
    null
  );

  const switchView = (next: LoginView) => {
    setError(null);
    setSuccessMsg(null);
    setView(next);
  };

  const finishLogin = async (preview: AuthenticatedPreview) => {
    setSignedInUser(preview);
    setView("greeting");
    await refreshUser();
    setTimeout(() => {
      router.push(
        preview.role === "FOUNDER" ? "/founder/dashboard" : "/operator/home"
      );
    }, 1200);
  };

  const handleFounderLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError("Please enter both email and password.");
      return;
    }

    setSubmittingFounder(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as {
        user?: { name: string; role: "FOUNDER" | "OPERATOR" };
        error?: string;
      };
      if (!res.ok || !data.user) {
        setError(data.error || "Invalid email or password.");
        return;
      }
      await finishLogin({
        name: data.user.name,
        role: data.user.role,
      });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmittingFounder(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmittingOp(true);
    try {
      const res = await fetch("/api/auth/operator/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operatorCode: operatorCode.trim(),
          phone: operatorPhone.trim(),
        }),
      });
      const data = (await res.json()) as {
        maskedPhone?: string;
        isTrustedDevice?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Could not send OTP.");
        return;
      }
      setMaskedPhone(data.maskedPhone || "");
      setOtpStep("verify");
      setSuccessMsg(
        `6-digit OTP sent to ${data.maskedPhone || "your registered mobile"}.`
      );
    } catch {
      setError("Network error while requesting OTP.");
    } finally {
      setSubmittingOp(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittingOp(true);
    try {
      const res = await fetch("/api/auth/operator/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operatorCode: operatorCode.trim(),
          otp: otpCode.trim(),
          trustDevice,
          deviceLabel:
            typeof navigator !== "undefined"
              ? navigator.userAgent.slice(0, 80)
              : "Mobile Device",
        }),
      });
      const data = (await res.json()) as {
        user?: {
          name: string;
          role: "FOUNDER" | "OPERATOR";
          operatorCode?: string | null;
        };
        trustedDevice?: boolean;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setError(data.error || "Invalid OTP.");
        return;
      }
      await finishLogin({
        name: data.user.name,
        role: data.user.role,
        operatorCode: data.user.operatorCode,
        trustedDevice: data.trustedDevice,
      });
    } catch {
      setError("Network error while verifying OTP.");
    } finally {
      setSubmittingOp(false);
    }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittingForgot(true);
    try {
      const res = await fetch("/api/auth/operator/forgot-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "request",
          name: forgotName.trim(),
          phone: forgotPhone.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Identity verification failed.");
        return;
      }
      setForgotStep("otp");
      setSuccessMsg("Verification OTP sent to your registered mobile.");
    } catch {
      setError("Network error.");
    } finally {
      setSubmittingForgot(false);
    }
  };

  const handleForgotVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittingForgot(true);
    try {
      const res = await fetch("/api/auth/operator/forgot-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          phone: forgotPhone.trim(),
          otp: forgotOtp.trim(),
        }),
      });
      const data = (await res.json()) as {
        operatorCode?: string;
        error?: string;
      };
      if (!res.ok || !data.operatorCode) {
        setError(data.error || "OTP verification failed.");
        return;
      }
      setRecoveredCode(data.operatorCode);
      setForgotStep("found");
      setSuccessMsg(null);
    } catch {
      setError("Network error.");
    } finally {
      setSubmittingForgot(false);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col justify-between bg-[#FEFAE0] px-4 py-6">
      <div className="space-y-5">
        {/* ZNS Brand Header */}
        <div className="pt-3 text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#264653] text-white shadow-md">
            <span className="text-xl font-extrabold tracking-tight">ZNS</span>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1D2930]">
              ZNS Lead Tracker
            </h1>
            <p className="text-xs font-bold uppercase tracking-widest text-[#FB8500]">
              Zen Nova Solutions
            </p>
            <p className="mt-0.5 text-xs text-[#5C6B73]">
              &ldquo;We Give Vision to Your Brand&rdquo;
            </p>
          </div>
        </div>

        {/* Error / Success Alerts */}
        {error && (
          <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-[#E6F2E8] p-3.5 text-xs font-semibold text-[#264653]">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* 1. WELCOME SCREEN: TWO ACCESS CARDS */}
        {view === "welcome" && (
          <div className="space-y-3">
            <div className="px-1">
              <h2 className="text-base font-extrabold text-[#1D2930]">
                Choose Your Access
              </h2>
              <p className="text-xs text-[#5C6B73]">
                Authorized Zen Nova Solutions team members only
              </p>
            </div>

            <button
              type="button"
              onClick={() => switchView("operator")}
              className="w-full text-left rounded-2xl border border-[#264653]/12 bg-white p-4 shadow-xs transition-all hover:border-[#FB8500] active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FB8500]/15 text-[#FB8500]">
                    <UserCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-[#1D2930]">
                      Operator Access
                    </p>
                    <p className="text-xs text-[#5C6B73]">
                      Sign in with Operator ID + Mobile OTP
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-[#FB8500]" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => switchView("founder")}
              className="w-full text-left rounded-2xl border border-[#264653]/12 bg-white p-4 shadow-xs transition-all hover:border-[#264653] active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#264653]/10 text-[#264653]">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-[#1D2930]">
                      Founder Access
                    </p>
                    <p className="text-xs text-[#5C6B73]">
                      Admin sign in with Email + Password
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-[#264653]" />
              </div>
            </button>

            <div className="rounded-2xl bg-[#E6F2E8] p-3.5 text-xs text-[#264653]">
              <p className="font-bold">Private Team Workspace</p>
              <p className="mt-0.5 text-[11px] text-[#5C6B73]">
                Public registration is disabled. Contact a Founder if you need
                an Operator ID.
              </p>
            </div>
          </div>
        )}

        {/* 2. OPERATOR ACCESS: OPERATOR ID + MOBILE OTP */}
        {view === "operator" && (
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setOtpStep("request");
                  switchView("welcome");
                }}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEFAE0] text-[#264653]"
                aria-label="Back"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h2 className="text-base font-extrabold text-[#1D2930]">
                  Operator Sign In
                </h2>
                <p className="text-[11px] text-[#5C6B73]">
                  {otpStep === "request"
                    ? "Enter your Operator ID & mobile number"
                    : `Enter OTP sent to ${maskedPhone}`}
                </p>
              </div>
            </div>

            {otpStep === "request" ? (
              <form onSubmit={handleRequestOtp} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#1D2930]">
                    Unique Operator ID
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B73]" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. ZNS-OP-01"
                      value={operatorCode}
                      onChange={(e) =>
                        setOperatorCode(e.target.value.toUpperCase())
                      }
                      className="h-12 w-full rounded-xl border border-[#264653]/20 bg-white pl-10 pr-3 text-sm font-semibold uppercase tracking-wide"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#1D2930]">
                    Registered Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B73]" />
                    <input
                      type="tel"
                      required
                      placeholder="+91 98801 45001"
                      value={operatorPhone}
                      onChange={(e) => setOperatorPhone(e.target.value)}
                      className="h-12 w-full rounded-xl border border-[#264653]/20 bg-white pl-10 pr-3 text-sm"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="secondary"
                  size="lg"
                  className="w-full"
                  disabled={submittingOp}
                >
                  {submittingOp ? "Sending OTP..." : "Send Mobile OTP"}
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setForgotStep("identity");
                    switchView("forgot-id");
                  }}
                  className="flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-bold text-[#264653] hover:text-[#FB8500]"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>Forgot Operator ID?</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#1D2930]">
                    6-Digit OTP
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="••••••"
                    value={otpCode}
                    onChange={(e) =>
                      setOtpCode(e.target.value.replace(/\D/g, ""))
                    }
                    className="h-14 w-full rounded-xl border border-[#264653]/25 bg-white text-center text-2xl font-extrabold tracking-[0.4em] text-[#264653]"
                  />
                </div>

                <label className="flex items-start gap-2.5 rounded-xl bg-[#E6F2E8] p-3 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={trustDevice}
                    onChange={(e) => setTrustDevice(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#264653]"
                  />
                  <div>
                    <span className="font-bold text-[#264653]">
                      Trust this mobile device
                    </span>
                    <p className="text-[11px] text-[#5C6B73]">
                      Keep me signed in securely for 30 days on this phone.
                    </p>
                  </div>
                </label>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={submittingOp || otpCode.length !== 6}
                >
                  {submittingOp ? "Verifying..." : "Verify OTP & Sign In"}
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setOtpStep("request");
                    setOtpCode("");
                  }}
                  className="w-full text-center text-xs font-semibold text-[#5C6B73]"
                >
                  Change Operator ID or resend OTP
                </button>
              </form>
            )}
          </Card>
        )}

        {/* 3. FORGOT OPERATOR ID */}
        {view === "forgot-id" && (
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => switchView("operator")}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEFAE0] text-[#264653]"
                aria-label="Back"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h2 className="text-base font-extrabold text-[#1D2930]">
                  Recover Operator ID
                </h2>
                <p className="text-[11px] text-[#5C6B73]">
                  Verify your identity with Name &amp; Mobile OTP
                </p>
              </div>
            </div>

            {forgotStep === "identity" && (
              <form onSubmit={handleForgotRequest} className="space-y-3.5">
                <input
                  type="text"
                  required
                  placeholder="Your Full Name"
                  value={forgotName}
                  onChange={(e) => setForgotName(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
                />
                <input
                  type="tel"
                  required
                  placeholder="Registered Mobile Number"
                  value={forgotPhone}
                  onChange={(e) => setForgotPhone(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#264653]/20 bg-white px-3 text-sm"
                />
                <Button
                  type="submit"
                  variant="secondary"
                  size="lg"
                  className="w-full"
                  disabled={submittingForgot}
                >
                  {submittingForgot ? "Verifying..." : "Send Verification OTP"}
                </Button>
              </form>
            )}

            {forgotStep === "otp" && (
              <form onSubmit={handleForgotVerify} className="space-y-3.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="6-Digit OTP"
                  value={forgotOtp}
                  onChange={(e) =>
                    setForgotOtp(e.target.value.replace(/\D/g, ""))
                  }
                  className="h-14 w-full rounded-xl border border-[#264653]/25 bg-white text-center text-2xl font-extrabold tracking-[0.4em]"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={submittingForgot || forgotOtp.length !== 6}
                >
                  {submittingForgot ? "Checking..." : "Reveal My Operator ID"}
                </Button>
              </form>
            )}

            {forgotStep === "found" && (
              <div className="space-y-3 rounded-2xl bg-[#E6F2E8] p-4 text-center">
                <p className="text-xs font-semibold text-[#264653]">
                  Your Unique Operator ID
                </p>
                <p className="text-2xl font-extrabold tracking-wider text-[#264653]">
                  {recoveredCode}
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => {
                    setOperatorCode(recoveredCode);
                    setOperatorPhone(forgotPhone);
                    setOtpStep("request");
                    switchView("operator");
                  }}
                >
                  Use This ID to Sign In →
                </Button>
              </div>
            )}
          </Card>
        )}

        {/* 4. FOUNDER ACCESS: EMAIL + PASSWORD */}
        {view === "founder" && (
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => switchView("welcome")}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEFAE0] text-[#264653]"
                aria-label="Back"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <h2 className="text-base font-extrabold text-[#1D2930]">
                  Founder Access
                </h2>
                <p className="text-[11px] text-[#5C6B73]">
                  Sign in with your Zen Nova Solutions admin account
                </p>
              </div>
            </div>

            <form onSubmit={handleFounderLogin} className="space-y-3.5">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B73]" />
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  placeholder="Founder Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#264653]/20 bg-white pl-10 pr-3 text-sm"
                />
              </div>

              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B73]" />
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#264653]/20 bg-white pl-10 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#5C6B73]"
                  aria-label="Toggle password"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={submittingFounder}
              >
                {submittingFounder ? "Signing in..." : "Sign In as Founder"}
              </Button>
            </form>
          </Card>
        )}

        {/* 5. PERSONALIZED WELCOME AFTER LOGIN */}
        {view === "greeting" && signedInUser && (
          <Card className="border-emerald-200 bg-[#E6F2E8] p-6 text-center space-y-3">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#264653] text-white shadow-sm">
              <Sparkles className="h-7 w-7 text-[#FB8500]" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FB8500]">
                {signedInUser.role === "FOUNDER"
                  ? "Founder Access Verified"
                  : `Operator ${signedInUser.operatorCode || ""}`}
              </p>
              <h2 className="text-xl font-extrabold text-[#264653]">
                Welcome back, {signedInUser.name}!
              </h2>
              {signedInUser.trustedDevice && (
                <p className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#264653]">
                  <Smartphone className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Trusted Device Registered</span>
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="primary"
              className="w-full"
              onClick={() =>
                router.push(
                  signedInUser.role === "FOUNDER"
                    ? "/founder/dashboard"
                    : "/operator/home"
                )
              }
            >
              Continue to Workspace →
            </Button>
          </Card>
        )}
      </div>

      <p className="pt-6 text-center text-[11px] text-[#5C6B73]">
        Zen Nova Solutions · Secure Team Access
      </p>
    </main>
  );
}
