"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import {
  PasswordInput,
  AlertBox,
  usePasswordValidation,
} from "@/components/auth/AuthUi";
import Link from "next/link";
import Image from "next/image";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V} 0%, ${P} 100%)`;
const BG = "#08080f";
const BORDER = "rgba(124,58,237,0.10)";
const BORDER_FOCUS = "rgba(124,58,237,0.45)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";
const MUTED_STRONG = "rgba(232,228,240,0.72)";

// ─── Perks data ───────────────────────────────────────────────────────────────
const PERKS = [
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
      </svg>
    ),
    title: "Fan Pass",
    desc: "Earn XP and unlock exclusive rewards every season",
    color: "#a78bfa",
  },
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 11V7a4 4 0 00-8 0v4" />
        <path d="M5 9h14l1 12H4L5 9z" />
      </svg>
    ),
    title: "Fan Shop",
    desc: "Spend coins on badges, boosts, gifts and more",
    color: "#fbbf24",
  },
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    ),
    title: "Direct Messages",
    desc: "Talk directly with your favourite creators",
    color: "#38bdf8",
  },
  {
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    ),
    title: "Discover",
    desc: "Find creators you love across every category",
    color: "#4ade80",
  },
];

// ─── Global Styles ────────────────────────────────────────────────────────────
const AUTH_STYLES = `
  @keyframes fadeInUp {
    from { opacity: 0; transform: translateY(24px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeInLeft {
    from { opacity: 0; transform: translateX(-20px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }
  @keyframes breathe {
    0%, 100% { opacity: 0.5; }
    50% { opacity: 1; }
  }
  @keyframes pulse-ring {
    0% { box-shadow: 0 0 0 0 rgba(124,58,237,0.3); }
    70% { box-shadow: 0 0 0 8px rgba(124,58,237,0); }
    100% { box-shadow: 0 0 0 0 rgba(124,58,237,0); }
  }
  @keyframes perkSlide {
    from { opacity: 0; transform: translateX(-16px); }
    to { opacity: 1; transform: translateX(0); }
  }

  .animate-fade-in-up { animation: fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both; }
  .animate-fade-in-left { animation: fadeInLeft 0.6s cubic-bezier(0.16, 1, 0.3, 1) both; }
  .animate-fade-in { animation: fadeIn 0.5s ease both; }

  .auth-input {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .auth-input:focus {
    border-color: ${BORDER_FOCUS} !important;
    box-shadow: 0 0 0 3px rgba(124,58,237,0.08), 0 4px 16px rgba(0,0,0,0.15);
    background: rgba(255,255,255,0.05) !important;
  }
  .auth-input::placeholder {
    color: rgba(232,228,240,0.25);
    transition: color 0.3s ease;
  }
  .auth-input:focus::placeholder {
    color: rgba(232,228,240,0.4);
  }

  .btn-submit {
    position: relative;
    overflow: hidden;
    transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .btn-submit::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 60%);
    opacity: 0;
    transition: opacity 0.35s ease;
  }
  .btn-submit::after {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.12), transparent);
  }
  .btn-submit:hover::before { opacity: 1; }
  .btn-submit:hover::after { animation: shimmer 0.8s ease forwards; }
  .btn-submit:hover {
    transform: translateY(-2px) scale(1.01);
    box-shadow: 0 16px 40px rgba(124,58,237,0.35) !important;
  }
  .btn-submit:active {
    transform: translateY(0) scale(0.98);
  }

  .btn-social {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .btn-social:hover {
    transform: translateY(-1px);
    border-color: rgba(124,58,237,0.3) !important;
    background: rgba(255,255,255,0.08) !important;
    box-shadow: 0 8px 24px rgba(0,0,0,0.2);
  }
  .btn-social:active {
    transform: translateY(0) scale(0.98);
  }

  .link-hover {
    transition: all 0.25s ease;
    position: relative;
  }
  .link-hover:hover {
    opacity: 1 !important;
  }
  .link-hover::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 0;
    width: 0;
    height: 1px;
    background: ${V};
    transition: width 0.3s ease;
  }
  .link-hover:hover::after {
    width: 100%;
  }

  .perk-item {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .perk-item:hover {
    transform: translateX(4px);
    background: rgba(124,58,237,0.04) !important;
    border-color: rgba(124,58,237,0.2) !important;
  }

  .logo-glow {
    animation: pulse-ring 3s ease-in-out infinite;
  }
`;

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  const validation = usePasswordValidation(password);

  useEffect(() => {
    setMounted(true);
  }, []);

  function validate(): string | null {
    if (!name.trim()) return "Please enter your name.";
    if (!email.trim()) return "Please enter your email address.";
    if (!/\S+@\S+\.\S+/.test(email)) return "Please enter a valid email address.";
    if (!validation.isValid) return "Please choose a stronger password (at least 3 requirements).";
    if (password !== confirm) return "Passwords do not match.";
    return null;
  }

  async function handleSignup() {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Sign up failed. Please try again.");
        return;
      }
      router.push(`/verify-email-modal?email=${encodeURIComponent(email.trim())}`);
    } catch (e: any) {
      setError(e.message ?? "Sign up failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    await authClient.signIn.social({ provider: "google", callbackURL: "/dashboard" });
  }

  const canSubmit = !!name && !!email && !!password && !!confirm;

  if (!mounted) return null;

  return (
    <div
      className="min-h-screen flex"
      style={{
        background: BG,
        fontFamily: "'Inter', 'Be Vietnam Pro', -apple-system, sans-serif",
      }}
    >
      <style>{AUTH_STYLES}</style>

      {/* ── Left panel — branding ── */}
      <div className="hidden lg:flex lg:w-[46%] relative flex-col justify-between p-12 xl:p-16 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0" style={{ background: `linear-gradient(155deg, #140a24 0%, ${BG} 65%)` }} />
        <div
          className="absolute top-[-25%] left-[-12%] w-137.5 h-137.5 rounded-full opacity-[0.10]"
          style={{ background: `radial-gradient(circle, ${V}, transparent 68%)`, animation: "breathe 8s ease-in-out infinite" }}
        />
        <div
          className="absolute bottom-[-18%] right-[-8%] w-105 h-105 rounded-full opacity-[0.07]"
          style={{ background: `radial-gradient(circle, ${P}, transparent 70%)`, animation: "breathe 10s ease-in-out infinite 2s" }}
        />
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: "linear-gradient(rgba(124,58,237,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(124,58,237,0.1) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />

        {/* Logo */}
        <Link href="/" className="animate-fade-in" style={{ textDecoration: "none", animationDelay: "0.1s" }}>
          <div className="relative z-10 flex items-center gap-2">
            <Image src="/fanzluv-logo.png" alt="" width={44} height={32} className="logo-glow h-auto w-11 shrink-0 object-contain" />
            <span className="text-[20px] font-bold tracking-tight" style={{ color: TEXT }}>
              Fanzluv
            </span>
          </div>
        </Link>

        {/* Perks */}
        <div className="relative z-10">
          <h2
            className="animate-fade-in-left mb-4 text-[38px] font-extrabold leading-[1.12] tracking-[-0.02em]"
            style={{ color: TEXT, animationDelay: "0.2s" }}
          >
            Your creator
            <br />
            <span
              style={{
                background: GRAD,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              journey starts here
            </span>
          </h2>
          <p
            className="animate-fade-in-left mb-9 text-[15px] leading-[1.75]"
            style={{ color: MUTED, animationDelay: "0.3s" }}
          >
            Everything you need to connect, earn and grow.
          </p>

          <div className="flex flex-col gap-3">
            {PERKS.map((perk, i) => (
              <div
                key={perk.title}
                className="perk-item flex items-start gap-4 rounded-xl border p-4"
                style={{
                  background: "rgba(255,255,255,0.02)",
                  borderColor: BORDER,
                  animation: `perkSlide 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${0.35 + i * 0.1}s both`,
                }}
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    background: `${perk.color}0a`,
                    borderColor: `${perk.color}1e`,
                  }}
                >
                  {perk.icon}
                </div>
                <div>
                  <p className="text-[13px] font-bold" style={{ color: TEXT }}>
                    {perk.title}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-relaxed" style={{ color: MUTED }}>
                    {perk.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom note */}
        <div className="animate-fade-in relative z-10" style={{ animationDelay: "0.8s" }}>
          <p className="flex items-center gap-2 text-[12px]" style={{ color: MUTED }}>
            <span className="flex h-5 w-5 items-center justify-center rounded-full" style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.2)" }}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </span>
            Free to join. No credit card required.
          </p>
        </div>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex-1 flex items-start justify-center px-6 py-12 sm:px-12 overflow-y-auto">
        <div className="w-full max-w-100">
          {/* Mobile logo */}
          <div className="animate-fade-in mb-9 flex items-center gap-2 lg:hidden">
            <Image src="/fanzluv-logo.png" alt="" width={44} height={32} className="h-auto w-11 shrink-0 object-contain" />
            <span className="text-[18px] font-bold tracking-tight" style={{ color: TEXT }}>
              Fanzluv
            </span>
          </div>

          {/* Heading */}
          <div className="animate-fade-in-up mb-8" style={{ animationDelay: "0.1s" }}>
            <h1 className="text-[26px] font-extrabold tracking-[-0.02em] leading-tight" style={{ color: TEXT }}>
              Create your account
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed" style={{ color: MUTED }}>
              Join Fanzluv and start connecting with creators
            </p>
          </div>

          {/* Google */}
          <button
            onClick={handleGoogle}
            disabled={googleLoading}
            className="btn-social animate-fade-in-up w-full flex items-center justify-center gap-3 rounded-xl border py-3.5 text-[13px] font-bold"
            style={{
              background: "rgba(255,255,255,0.03)",
              borderColor: "rgba(255,255,255,0.10)",
              color: MUTED_STRONG,
              opacity: googleLoading ? 0.6 : 1,
              cursor: googleLoading ? "not-allowed" : "pointer",
              animationDelay: "0.15s",
            }}
          >
            {googleLoading ? (
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
            )}
            Sign up with Google
          </button>

          {/* Divider */}
          <div className="animate-fade-in-up my-6 flex items-center gap-4" style={{ animationDelay: "0.2s" }}>
            <div className="flex-1 h-px" style={{ background: BORDER }} />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "rgba(232,228,240,0.25)" }}>
              or
            </span>
            <div className="flex-1 h-px" style={{ background: BORDER }} />
          </div>

          {/* Error */}
          {error && (
            <div className="animate-fade-in mb-5">
              <AlertBox type="error">{error}</AlertBox>
            </div>
          )}

          {/* Form fields */}
          <div className="flex flex-col gap-5">
            {/* Name */}
            <div className="animate-fade-in-up flex flex-col gap-2" style={{ animationDelay: "0.25s" }}>
              <label className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: MUTED }}>
                Full Name <span style={{ color: P }}>*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="auth-input w-full rounded-xl border px-4.5 py-3.5 text-[14px] outline-none"
                style={{
                  background: "rgba(255,255,255,0.03)",
                  borderColor: BORDER,
                  color: TEXT,
                  fontFamily: "inherit",
                }}
              />
            </div>

            {/* Email */}
            <div className="animate-fade-in-up flex flex-col gap-2" style={{ animationDelay: "0.3s" }}>
              <label className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: MUTED }}>
                Email Address <span style={{ color: P }}>*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="auth-input w-full rounded-xl border px-4.5 py-3.5 text-[14px] outline-none"
                style={{
                  background: "rgba(255,255,255,0.03)",
                  borderColor: BORDER,
                  color: TEXT,
                  fontFamily: "inherit",
                }}
              />
            </div>

            {/* Password */}
            <div className="animate-fade-in-up" style={{ animationDelay: "0.35s" }}>
              <PasswordInput
                label="Password"
                value={password}
                onChange={setPassword}
                placeholder="Create a strong password"
                required
                showStrength
                showRules
              />
            </div>

            {/* Confirm password */}
            <div className="animate-fade-in-up" style={{ animationDelay: "0.4s" }}>
              <PasswordInput
                label="Confirm Password"
                value={confirm}
                onChange={setConfirm}
                placeholder="Repeat your password"
                required
                isConfirm
                matchValue={password}
              />
            </div>

            {/* Submit */}
            <button
              onClick={handleSignup}
              disabled={loading || !canSubmit}
              className="btn-submit animate-fade-in-up w-full rounded-xl py-4 text-[14px] font-bold text-white flex items-center justify-center gap-2.5 mt-1"
              style={{
                background: loading || !canSubmit ? "rgba(124,58,237,0.25)" : GRAD,
                boxShadow: loading || !canSubmit ? "none" : "0 12px 32px rgba(124,58,237,0.25)",
                opacity: loading ? 0.7 : 1,
                cursor: loading || !canSubmit ? "not-allowed" : "pointer",
                border: "none",
                animationDelay: "0.45s",
              }}
            >
              {loading && (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
              )}
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </div>

          {/* Terms note */}
          <p className="animate-fade-in-up mt-5 text-center text-[11px] leading-relaxed" style={{ color: "rgba(232,228,240,0.3)", animationDelay: "0.5s" }}>
            By signing up you agree to our{" "}
            <Link href="/terms" className="link-hover underline" style={{ color: MUTED, textDecoration: "underline" }}>
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="link-hover underline" style={{ color: MUTED, textDecoration: "underline" }}>
              Privacy Policy
            </Link>
          </p>

          {/* Sign in link */}
          <p className="animate-fade-in-up mt-6 text-center text-[13px]" style={{ color: MUTED, animationDelay: "0.55s" }}>
            Already have an account?{" "}
            <Link href="/login" className="link-hover font-bold" style={{ color: V, textDecoration: "none", opacity: 0.85 }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}