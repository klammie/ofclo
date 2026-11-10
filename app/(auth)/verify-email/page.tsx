"use client";
import { FormEvent, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { authClient } from "@/app/lib/auth-client";
import { AuthShell, AuthButton, AuthLink, AlertBox } from "@/components/auth/AuthUi";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V} 0%, ${P} 100%)`;
const BORDER_STRONG = "rgba(124,58,237,0.28)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

export default function VerifyEmailPage() {
  const searchParams = useSearchParams();
  const router       = useRouter();
  const token        = searchParams.get("token") ?? "";
  const sent         = searchParams.get("sent") === "true";

  const [status, setStatus] = useState<"verifying" | "success" | "error" | "sent" | "sending" | "resent">("verifying");
  const [error, setError]   = useState("");
  const [email, setEmail]   = useState(searchParams.get("email") ?? "");

  useEffect(() => {
    if (!token) {
      setStatus(sent ? "sent" : "error");
      setError(sent ? "" : "No verification token found.");
      return;
    }
    let cancelled = false;
    authClient.verifyEmail({ query: { token } })
      .then(({ error: verificationError }) => {
        if (cancelled) return;
        if (verificationError) {
          setStatus("error");
          setError(verificationError.message ?? "Verification failed. The link may have expired.");
          return;
        }
        setStatus("success");
        setTimeout(() => router.push("/dashboard"), 3000);
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setStatus("error");
        setError(e.message ?? "Verification failed. The link may have expired.");
      });
    return () => { cancelled = true; };
  }, [token, sent, router]);

  async function handleResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const { error: resendError } = await authClient.sendVerificationEmail({ email: email.trim() });
      if (resendError) throw new Error(resendError.message);
      setStatus("resent");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Could not resend the verification email.");
    }
  }

  return (
    <AuthShell
      title={
        status === "verifying" ? "Verifying your email…" :
        status === "success"   ? "Email verified! ✅" :
        sent && status !== "error" ? "Check your email" :
        "Verification failed"
      }
    >
      <div className="flex flex-col gap-5">
        {/* ── Verifying — animated spinner ring + floating envelope ── */}
        {status === "verifying" && (
          <div className="flex flex-col items-center gap-5 py-6" style={{ animation: "auFadeUp 0.5s ease both" }}>
            <div className="relative size-20">
              <div
                className="absolute inset-0 rounded-full"
                style={{ background: GRAD, opacity: 0.14, animation: "auBreathe 2.4s ease-in-out infinite" }}
              />
              <svg className="absolute inset-0 size-full" viewBox="0 0 80 80" style={{ animation: "auSpin 1.1s linear infinite" }}>
                <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(124,58,237,0.22)" strokeWidth="5" />
                <path d="M40 6 a34 34 0 0 1 34 34" fill="none" stroke={P} strokeWidth="5" strokeLinecap="round" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[26px]" style={{ animation: "auFloat 2.6s ease-in-out infinite" }}>
                ✉️
              </span>
            </div>
            <p className="text-[13px] font-semibold" style={{ color: MUTED }}>
              Verifying your email address…
            </p>
          </div>
        )}

        {/* ── Sent / sending / resent info ── */}
        {(status === "sent" || status === "sending" || status === "resent") && (
          <AlertBox type={status === "resent" ? "success" : "info"}>
            {status === "resent"
              ? "A new verification email has been sent."
              : "We sent a verification link to your email address. Check your inbox to continue."}
          </AlertBox>
        )}

        {/* ── Success — drawn checkmark + redirect CTA ── */}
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
              Your email has been verified. You&apos;re being redirected to your dashboard…
            </AlertBox>
            <AuthButton onClick={() => router.push("/dashboard")}>
              Go to Dashboard
            </AuthButton>
          </>
        )}

        {/* ── Error ── */}
        {status === "error" && <AlertBox type="error">{error}</AlertBox>}

        {/* ── Resend form ── */}
        {status !== "verifying" && status !== "success" && (
          <>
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
              <AuthButton type="submit" variant="ghost" disabled={status === "sending"}>
                {status === "sending" ? "Sending…" : "Resend Verification Email"}
              </AuthButton>
            </form>
            <p className="text-center text-[12px]" style={{ color: MUTED, animation: "auFadeUp 0.5s ease 0.15s both" }}>
              <AuthLink href="/login">Back to sign in</AuthLink>
            </p>
          </>
        )}
      </div>
    </AuthShell>
  );
}