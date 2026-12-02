"use client";
import { FormEvent, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import React from "react";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const CARD = "#1a1635";
const SURF = "#13112b";
const BORDER = "rgba(124,58,237,0.18)";
const TEXT = "#f0eaff";
const MUTED = "rgba(240,234,255,0.45)";

// ─── Styles ───────────────────────────────────────────────────────────────────
const EV_STYLES = `
  @keyframes evFadeIn {
    from { opacity: 0; transform: translateY(24px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes evPopIn {
    from { transform: scale(0.92); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
  }
  @keyframes evShimmer {
    0% { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes evSuccessPulse {
    0%, 100% { transform: scale(1); opacity: 0.35; }
    50% { transform: scale(1.1); opacity: 0.65; }
  }

  .ev-button {
    position: relative;
    overflow: hidden;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .ev-button::after {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent);
  }
  .ev-button:hover::after { animation: evShimmer 0.8s ease forwards; }
  .ev-button:hover { transform: translateY(-2px); filter: brightness(1.08); }
  .ev-button:active { transform: translateY(0) scale(0.98); }

  .ev-input {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .ev-input:focus {
    border-color: rgba(124,58,237,0.45) !important;
    box-shadow: 0 0 0 3px rgba(124,58,237,0.08);
    background: rgba(255,255,255,0.05) !important;
  }
`;

interface EmailVerificationModalProps {
  email: string;
  onComplete: () => void;
}

export function EmailVerificationModal({ email, onComplete }: EmailVerificationModalProps) {
  const router = useRouter();
  const [status, setStatus] = useState<"input" | "sending" | "success" | "error">("input");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(t);
  }, []);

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
      setTimeout(() => {
        onComplete();
        router.push("/dashboard");
      }, 2000);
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
      setStatus("input");
      setError("");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Could not send verification code.");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: "rgba(0,0,0,0.88)",
        backdropFilter: "blur(12px)",
        opacity: visible ? 1 : 0,
        transition: "opacity 0.3s ease",
      }}
      onClick={(e) => { if (e.target === e.currentTarget && !isSending) onComplete(); }}
    >
      <style>{EV_STYLES}</style>

      <div
        className="relative flex w-full max-w-md flex-col overflow-hidden rounded-[24px] border"
        style={{
          background: CARD,
          borderColor: BORDER,
          boxShadow: "0 24px 80px rgba(0,0,0,0.6)",
          maxHeight: "92vh",
          animation: visible ? "evPopIn 0.25s cubic-bezier(0.175,0.885,0.32,1.275)" : "none",
          fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif",
        }}
      >
        {/* Gradient bar */}
        <div className="h-1 shrink-0" style={{ background: GRAD }} />

        {/* Header */}
        <div
          className="flex shrink-0 items-center justify-between border-b px-5 py-4"
          style={{ borderColor: BORDER, background: SURF }}
        >
          <div>
            <h2 className="text-[15px] font-black" style={{ color: TEXT }}>
              {status === "success" ? "Email verified! ✅" :
               isSending ? "Processing…" :
               "Verify your email"}
            </h2>
          </div>
          <button
            onClick={onComplete}
            disabled={isSending}
            className="size-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "rgba(255,255,255,0.05)", color: MUTED, cursor: isSending ? "not-allowed" : "pointer" }}
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {/* ── Success state ── */}
          {status === "success" && (
            <div className="flex flex-col items-center gap-4" style={{ animation: "evFadeIn 0.5s ease both" }}>
              <div
                className="flex size-20 items-center justify-center rounded-full"
                style={{
                  background: "rgba(74,222,128,0.10)",
                  border: "1px solid rgba(74,222,128,0.35)",
                  boxShadow: "0 0 32px rgba(74,222,128,0.25)",
                  animation: "evSuccessPulse 2s ease-in-out infinite",
                }}
              >
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </div>
              <p className="text-[13px] leading-relaxed text-center" style={{ color: MUTED }}>
                Your account has been created and email verified. You&apos;re being redirected to your dashboard…
              </p>
            </div>
          )}

          {/* ── Error state ── */}
          {status === "error" && (
            <div
              className="w-full rounded-xl border px-4 py-3 flex items-center gap-2"
              style={{
                background: "rgba(239,57,118,0.08)",
                borderColor: "rgba(239,57,118,0.3)",
                animation: "evFadeIn 0.5s ease both",
              }}
            >
              <span>⚠️</span>
              <p className="text-[12px] font-bold flex-1" style={{ color: P }}>{error}</p>
              <button onClick={() => setError("")} style={{ color: MUTED }}>✕</button>
            </div>
          )}

          {/* ── Input state ── */}
          {status === "input" && (
            <div className="flex w-full flex-col gap-4" style={{ animation: "evFadeIn 0.5s ease both" }}>
              <div>
                <p className="text-[11px] mt-0.5" style={{ color: MUTED }}>
                  We sent a 6-digit verification code to <strong style={{ color: TEXT }}>{email}</strong>. Check your inbox and enter the code below.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div>
                  <label htmlFor="verification-code" className="mb-2 block text-[10px] font-black uppercase tracking-widest" style={{ color: MUTED }}>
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
                    className="ev-input w-full rounded-xl border py-3.5 px-4 text-[20px] font-bold text-center tracking-[0.5em] outline-none"
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      borderColor: BORDER,
                      color: TEXT,
                      fontFamily: "inherit",
                      letterSpacing: "0.5em",
                    }}
                    placeholder="000000"
                  />
                </div>
              </div>

              <p className="text-center text-[12px]" style={{ color: MUTED }}>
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
            </div>
          )}

          {/* ── Sending state ── */}
          {isSending && status !== "success" && (
            <div className="flex flex-col items-center gap-4">
              <svg className="animate-spin h-8 w-8" viewBox="0 0 24 24" fill="none" style={{ color: V }}>
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <p className="text-[13px]" style={{ color: MUTED }}>
                Processing…
              </p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center gap-3 px-5 py-4 border-t shrink-0" style={{ borderColor: BORDER }}>
          <button
            onClick={onComplete}
            disabled={isSending}
            className="flex-1 py-2.5 rounded-xl text-[12px] font-black border transition-all"
            style={{ background: "transparent", borderColor: BORDER, color: MUTED, cursor: isSending ? "not-allowed" : "pointer" }}
          >
            Cancel
          </button>
          {status === "input" && (
            <button
              onClick={(e) => {
                e.preventDefault();
                if (code.length === 6) {
                  const formEvent = { preventDefault: () => {} } as FormEvent<HTMLFormElement>;
                  handleVerify(formEvent);
                }
              }}
              disabled={isSending || code.length !== 6}
              className="flex-1 py-2.5 rounded-xl text-[12px] font-black text-white transition-all flex items-center justify-center gap-2"
              style={{
                background: isSending || code.length !== 6 ? "rgba(124,58,237,0.25)" : GRAD,
                boxShadow: isSending || code.length !== 6 ? "none" : "0 4px 14px rgba(124,58,237,0.3)",
                opacity: isSending ? 0.7 : 1,
                cursor: isSending || code.length !== 6 ? "not-allowed" : "pointer",
              }}
            >
              {isSending ? (
                <>
                  <svg className="animate-spin size-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="4"/>
                    <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg>
                  Verifying…
                </>
              ) : "Verify Email"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
