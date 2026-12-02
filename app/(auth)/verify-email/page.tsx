"use client";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { AuthShell, AuthButton, AuthLink, AlertBox } from "@/components/auth/AuthUi";
import React from "react";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V} 0%, ${P} 100%)`;
const BORDER_STRONG = "rgba(124,58,237,0.28)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <AuthShell title="Verifying your email…">
          <p className="text-center text-[12px]" style={{ color: MUTED }}>
            Loading verification…
          </p>
        </AuthShell>
      }
    >
      <VerifyEmailForm />
    </Suspense>
  );
}

function VerifyEmailForm() {
  const searchParams = useSearchParams();
  const router       = useRouter();
  const sent         = searchParams.get("sent") === "true";

  const [status, setStatus] = useState<"email" | "input" | "sending" | "success" | "error" | "resent">("email");
  const [isSending, setIsSending] = useState(false);
  const [error, setError]   = useState("");
  const [email, setEmail]   = useState(searchParams.get("email") ?? "");
  const [code, setCode]     = useState("");

  useEffect(() => {
    if (sent && email) {
      // If coming from signup, skip email input and go to code input
      setStatus("input");
    }
  }, [sent, email]);

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.length !== 6) {
      setError("Please enter the 6-digit code");
      return;
    }
    setStatus("sending");
    setIsSending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Verification failed");
      setStatus("success");
      setTimeout(() => router.push("/dashboard"), 2000);
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Verification failed. Please try again.");
    } finally {
      setIsSending(false);
    }
  }

  async function handleResend(event?: React.MouseEvent<HTMLButtonElement> | FormEvent<HTMLFormElement>) {
    if (event && 'preventDefault' in event) {
      event.preventDefault();
    }
    setStatus("sending");
    setIsSending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/send-verification-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to send code");
      setStatus("resent");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Could not send verification code.");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <AuthShell
      title={
        status === "success" ? "Email verified! ✅" :
        isSending ? "Processing…" :
        status === "email" ? "Enter your email" :
        "Verify your email"
      }
    >
      <div className="flex flex-col gap-5">
        {/* ── Sending info ── */}
        {isSending && (
          <AlertBox type="info">
            Sending verification code…
          </AlertBox>
        )}

        {/* ── Success ── */}
        {status === "success" && (
          <>
            <div className="flex justify-center py-2" style={{ animation: "auFadeUp 0.5s ease both" }}>
              <div
                className="flex size-20 items-center justify-center rounded-full"
                style={{
                  background: "rgba(74,222,128,0.10)",
                  border: "1px solid rgba(74,222,128,0.35)",
                  boxShadow: "0 0 32px rgba(74,222,128,0.25)",
                  animation: "auPopIn 0.45s cubic-bezier(0.175, 0.885, 0.32, 1.275) both",
                }}
              >
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" style={{ strokeDasharray: 48, animation: "auDraw 0.6s ease 0.25s both" }} />
                </svg>
              </div>
            </div>
            <AlertBox type="success">
              Your account has been created and email verified. You&apos;re being redirected to your dashboard…
            </AlertBox>
            <AuthButton onClick={() => router.push("/dashboard")}>
              Go to Dashboard
            </AuthButton>
          </>
        )}

        {/* ── Error ── */}
        {status === "error" && <AlertBox type="error">{error}</AlertBox>}

        {/* ── Email input form (for resending or initial request) ── */}
        {status === "email" && (
          <>
            <p className="text-[13px]" style={{ color: MUTED }}>
              Enter your email address to receive a verification code.
            </p>
            <form onSubmit={handleResend} className="flex flex-col gap-3.5" style={{ animation: "auFadeUp 0.5s ease 0.1s both" }}>
              <label htmlFor="verification-email" className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
                Email address
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-[12px]"
                  style={{ color: "rgba(232,228,240,0.35)", background: "rgba(124,58,237,0.08)" }}
                >
                  ✉️
                </span>
                <input
                  id="verification-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="au-input w-full rounded-xl border py-3 pl-10 pr-4 text-[13px] outline-none"
                  style={{
                    background:  "rgba(255,255,255,0.03)",
                    borderColor: BORDER_STRONG,
                    color:       TEXT,
                    fontFamily:  "inherit",
                  }}
                />
              </div>
              <AuthButton type="submit" variant="ghost" disabled={isSending}>
                {isSending ? "Sending…" : "Send Verification Code"}
              </AuthButton>
            </form>
            <p className="text-center text-[12px]" style={{ color: MUTED, animation: "auFadeUp 0.5s ease 0.15s both" }}>
              <AuthLink href="/login">Back to sign in</AuthLink>
            </p>
          </>
        )}

        {/* ── Code input form ── */}
        {status === "input" && (
          <>
            <AlertBox type="info">
              We sent a 6-digit verification code to <strong>{email}</strong>. Check your inbox and enter the code below.
            </AlertBox>
            <form onSubmit={handleVerify} className="flex flex-col gap-5" style={{ animation: "auFadeUp 0.5s ease 0.1s both" }}>
              <div>
                <label htmlFor="verification-code" className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
                  Verification Code
                </label>
                <input
                  id="verification-code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(event) => {
                    const value = event.target.value.replace(/\D/g, "");
                    setCode(value);
                  }}
                  className="au-input w-full rounded-xl border py-3.5 px-4 text-[20px] font-bold text-center tracking-[0.5em] outline-none"
                  style={{
                    background:  "rgba(255,255,255,0.03)",
                    borderColor: BORDER_STRONG,
                    color:       TEXT,
                    fontFamily:  "inherit",
                    letterSpacing: "0.5em",
                  }}
                  placeholder="000000"
                />
              </div>
              <AuthButton type="submit" disabled={isSending || code.length !== 6}>
                {isSending ? "Verifying…" : "Verify Email"}
              </AuthButton>
            </form>
            <p className="text-center text-[12px]" style={{ color: MUTED, animation: "auFadeUp 0.5s ease 0.15s both" }}>
              Didn't receive the code?{" "}
              <button
                onClick={handleResend}
                disabled={isSending}
                className="underline hover:opacity-80 disabled:opacity-50"
                style={{ color: TEXT }}
              >
                Resend
              </button>
            </p>
          </>
        )}

        {/* ── Resent state ── */}
        {status === "resent" && (
          <>
            <AlertBox type="success">
              A new verification code has been sent to <strong>{email}</strong>.
            </AlertBox>
            <form onSubmit={handleVerify} className="flex flex-col gap-5" style={{ animation: "auFadeUp 0.5s ease 0.1s both" }}>
              <div>
                <label htmlFor="verification-code" className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
                  Verification Code
                </label>
                <input
                  id="verification-code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(event) => {
                    const value = event.target.value.replace(/\D/g, "");
                    setCode(value);
                  }}
                  className="au-input w-full rounded-xl border py-3.5 px-4 text-[20px] font-bold text-center tracking-[0.5em] outline-none"
                  style={{
                    background:  "rgba(255,255,255,0.03)",
                    borderColor: BORDER_STRONG,
                    color:       TEXT,
                    fontFamily:  "inherit",
                    letterSpacing: "0.5em",
                  }}
                  placeholder="000000"
                />
              </div>
              <AuthButton type="submit" disabled={isSending || code.length !== 6}>
                {isSending ? "Verifying…" : "Verify Email"}
              </AuthButton>
            </form>
          </>
        )}
      </div>
    </AuthShell>
  );
}