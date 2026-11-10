"use client";
import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";

// ─── Theme ────────────────────────────────────────────────────────────────────
const P      = "#ef3976";
const V      = "#7c3aed";
const GRAD   = `linear-gradient(135deg, ${V} 0%, ${P} 100%)`;
const CARD   = "#121222";
const BG     = "#08080f";
const SURF   = "#0c0c18";
const BORDER = "rgba(124,58,237,0.14)";
const BORDER_STRONG = "rgba(124,58,237,0.28)";
const TEXT   = "#e8e4f0";
const MUTED  = "rgba(232,228,240,0.50)";
const MUTED_STRONG = "rgba(232,228,240,0.72)";

export function cn(...c: (string | boolean | undefined | null)[]) {
  return c.filter(Boolean).join(" ");
}

// ─── Shared styles / animations ───────────────────────────────────────────────
const AUTH_UI_STYLES = `
  @keyframes auFadeUp {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes auPopIn {
    from { opacity: 0; transform: scale(0.92); }
    to   { opacity: 1; transform: scale(1); }
  }
  @keyframes auBreathe {
    0%, 100% { opacity: 0.55; transform: scale(1); }
    50%      { opacity: 1;    transform: scale(1.06); }
  }
  @keyframes auFloat {
    0%, 100% { transform: translateY(0); }
    50%      { transform: translateY(-8px); }
  }
  @keyframes auShimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes auDraw {
    from { stroke-dashoffset: 48; }
    to   { stroke-dashoffset: 0; }
  }
  @keyframes auSpin { to { transform: rotate(360deg); } }
  @keyframes auBlink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }

  .au-input {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .au-input:focus {
    border-color: rgba(124,58,237,0.5) !important;
    box-shadow: 0 0 0 3px rgba(124,58,237,0.10);
    background: rgba(255,255,255,0.05) !important;
  }
  .au-input::placeholder { color: rgba(232,228,240,0.28); transition: color 0.3s ease; }
  .au-input:focus::placeholder { color: rgba(232,228,240,0.45); }

  .au-btn {
    position: relative;
    overflow: hidden;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .au-btn::after {
    content: '';
    position: absolute;
    top: 0; left: -100%;
    width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.16), transparent);
  }
  .au-btn:hover:not(:disabled)::after { animation: auShimmer 0.8s ease forwards; }
  .au-btn:hover:not(:disabled) { transform: translateY(-2px); }
  .au-btn:active:not(:disabled) { transform: translateY(0) scale(0.98); }
  .au-btn:disabled { cursor: not-allowed; }

  .au-link {
    position: relative;
    transition: color 0.25s ease;
  }
  .au-link::after {
    content: '';
    position: absolute;
    left: 0; bottom: -2px;
    height: 1px; width: 0;
    background: currentColor;
    transition: width 0.3s ease;
  }
  .au-link:hover::after { width: 100%; }

  .au-otp { transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1); }
  .au-eye { transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); }
  .au-eye:hover { background: rgba(255,255,255,0.06); transform: scale(1.06); }
  .au-eye:active { transform: scale(0.94); }
`;

// ══════════════════════════════════════════════════════════════════════════════
// PASSWORD VALIDATION HOOK — logic unchanged
// ══════════════════════════════════════════════════════════════════════════════
export interface PasswordRule {
  id:    string;
  label: string;
  test:  (pw: string) => boolean;
}

const RULES: PasswordRule[] = [
  { id: "length",    label: "At least 8 characters",  test: (pw) => pw.length >= 8          },
  { id: "uppercase", label: "One uppercase letter",   test: (pw) => /[A-Z]/.test(pw)        },
  { id: "lowercase", label: "One lowercase letter",   test: (pw) => /[a-z]/.test(pw)        },
  { id: "number",    label: "One number",             test: (pw) => /\d/.test(pw)           },
  { id: "special",   label: "One special character",  test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export interface PasswordValidationResult {
  score:   number;
  label:   "Weak" | "Fair" | "Good" | "Strong" | "Very Strong" | "";
  color:   string;
  passed:  PasswordRule[];
  failed:  PasswordRule[];
  isValid: boolean;
  isStrong: boolean;
}

export function usePasswordValidation(password: string): PasswordValidationResult {
  const passed = RULES.filter((r) => r.test(password));
  const failed = RULES.filter((r) => !r.test(password));
  const score  = passed.length;
  const label =
    !password   ? ""            :
    score <= 1  ? "Weak"        :
    score === 2 ? "Fair"        :
    score === 3 ? "Good"        :
    score === 4 ? "Strong"      :
    "Very Strong";
  const color =
    score <= 1  ? P             :
    score === 2 ? "#fb923c"     :
    score === 3 ? "#fbbf24"     :
    score === 4 ? "#4ade80"     :
    "#22c55e";
  return { score, label, color, passed, failed, isValid: score >= 3, isStrong: score === 5 };
}

// ══════════════════════════════════════════════════════════════════════════════
// PASSWORD INPUT — logic unchanged, polished styling
// ══════════════════════════════════════════════════════════════════════════════
interface PasswordInputProps {
  label?:        string;
  value:         string;
  onChange:      (v: string) => void;
  placeholder?:  string;
  error?:        string;
  required?:     boolean;
  disabled?:     boolean;
  showStrength?: boolean;
  showRules?:    boolean;
  isConfirm?:    boolean;
  matchValue?:   string;
}

export function PasswordInput({
  label       = "Password",
  value,
  onChange,
  placeholder = "Enter your password",
  error,
  required,
  disabled,
  showStrength = false,
  showRules    = false,
  isConfirm    = false,
  matchValue,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const validation = usePasswordValidation(value);

  const confirmError =
    isConfirm && matchValue !== undefined && value.length > 0 && value !== matchValue
      ? "Passwords do not match"
      : undefined;
  const displayError = error ?? confirmError;

  return (
    <div className="flex flex-col gap-2">
      {/* Label */}
      <label className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
        {label}
        {required && <span style={{ color: P }}> *</span>}
      </label>

      {/* Input row */}
      <div className="relative">
        <span
          className="pointer-events-none absolute left-3.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-[12px]"
          style={{ color: "rgba(232,228,240,0.35)", background: "rgba(124,58,237,0.08)" }}
        >
          🔒
        </span>
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          autoComplete={isConfirm ? "new-password" : "current-password"}
          className="au-input w-full rounded-xl border px-3.5 py-3 text-[13px] outline-none"
          style={{
            paddingLeft:  "2.9rem",
            paddingRight: "3rem",
            background:   "rgba(255,255,255,0.03)",
            borderColor:  displayError
              ? "rgba(239,57,118,0.5)"
              : (!isConfirm && showStrength && value)
                ? validation.color + "60"
                : BORDER_STRONG,
            color:       TEXT,
            fontFamily:  "inherit",
            opacity:     disabled ? 0.6 : 1,
          }}
        />
        {/* Show / Hide toggle */}
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          disabled={disabled}
          className="au-eye absolute right-2.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg"
          style={{
            color:  MUTED,
            background: "transparent",
            border: "none",
            cursor: disabled ? "not-allowed" : "pointer",
          }}
          aria-label={visible ? "Hide password" : "Show password"}
          title={visible ? "Hide password" : "Show password"}
        >
          {visible ? (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
              <line x1="1" y1="1" x2="23" y2="23"/>
            </svg>
          ) : (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          )}
        </button>
      </div>

      {/* Error */}
      {displayError && (
        <p className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color: P, animation: "auFadeUp 0.3s ease both" }}>
          <span className="flex size-4 items-center justify-center rounded-full text-[9px]" style={{ background: "rgba(239,57,118,0.15)" }}>⚠</span>
          {displayError}
        </p>
      )}

      {/* Strength meter */}
      {showStrength && !isConfirm && value && (
        <div className="flex flex-col gap-2 mt-0.5" style={{ animation: "auFadeUp 0.3s ease both" }}>
          <div className="flex items-center gap-2">
            <div className="flex flex-1 gap-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-1.5 flex-1 rounded-full transition-all duration-300"
                  style={{
                    background: i <= validation.score ? validation.color : "rgba(124,58,237,0.15)",
                    boxShadow:  i <= validation.score ? `0 0 6px ${validation.color}55` : "none",
                  }}
                />
              ))}
            </div>
            <span className="w-16 text-right text-[10px] font-bold transition-colors" style={{ color: validation.color }}>
              {validation.label}
            </span>
          </div>

          {/* Rule checklist */}
          {showRules && (
            <div className="grid grid-cols-1 gap-1.5">
              {RULES.map((rule) => {
                const ok = rule.test(value);
                return (
                  <div key={rule.id} className="flex items-center gap-2">
                    <span
                      className="flex size-4 flex-shrink-0 items-center justify-center rounded-full border text-[9px] font-bold transition-all duration-200"
                      style={{
                        background: ok ? validation.color + "20" : "rgba(124,58,237,0.08)",
                        color:      ok ? validation.color : "rgba(232,228,240,0.25)",
                        borderColor: ok ? validation.color + "40" : "rgba(124,58,237,0.12)",
                        transform:  ok ? "scale(1.05)" : "scale(1)",
                      }}
                    >
                      {ok ? "✓" : "○"}
                    </span>
                    <span className="text-[10px] transition-colors duration-200" style={{ color: ok ? MUTED_STRONG : "rgba(232,228,240,0.3)" }}>
                      {rule.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Confirm match */}
      {isConfirm && value && !confirmError && (
        <p className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color: "#4ade80", animation: "auFadeUp 0.3s ease both" }}>
          <span className="flex size-4 items-center justify-center rounded-full text-[9px]" style={{ background: "rgba(74,222,128,0.15)" }}>✓</span>
          Passwords match
        </p>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// AUTH SHELL — polished full-screen wrapper
// ══════════════════════════════════════════════════════════════════════════════
export function AuthShell({ children, title, subtitle }: {
  children: React.ReactNode; title: React.ReactNode; subtitle?: string;
}) {
  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12"
      style={{ background: BG, fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif" }}
    >
      <style>{AUTH_UI_STYLES}</style>

      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute -left-40 -top-40 size-[520px] rounded-full"
          style={{ background: `radial-gradient(circle, ${V}, transparent 70%)`, opacity: 0.13, animation: "auBreathe 8s ease-in-out infinite" }}
        />
        <div
          className="absolute -bottom-40 -right-40 size-[520px] rounded-full"
          style={{ background: `radial-gradient(circle, ${P}, transparent 70%)`, opacity: 0.10, animation: "auBreathe 10s ease-in-out infinite 2s" }}
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: "linear-gradient(rgba(124,58,237,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(124,58,237,0.08) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            opacity: 0.02,
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-md" style={{ animation: "auFadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both" }}>
        {/* Logo */}
        <div className="mb-8 flex justify-center">
          <Link href="/" className="flex items-center gap-1.5" style={{ textDecoration: "none" }}>
            <Image src="/fanzluv-logo.png" alt="" width={44} height={32} className="h-auto w-11 shrink-0 object-contain" />
            <span className="text-[20px] font-extrabold tracking-tight" style={{ color: TEXT }}>Fanzluv</span>
          </Link>
        </div>

        {/* Card */}
        <div
          className="overflow-hidden rounded-3xl border"
          style={{
            background: CARD,
            borderColor: BORDER_STRONG,
            boxShadow: "0 24px 70px rgba(0,0,0,0.5), 0 0 0 1px rgba(124,58,237,0.08)",
            animation: "auPopIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) 0.1s both",
          }}
        >
          <div className="h-[3px]" style={{ background: GRAD }} />
          <div className="p-8">
            <div className="mb-6">
              <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.02em]" style={{ color: TEXT }}>{title}</h1>
              {subtitle && <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: MUTED }}>{subtitle}</p>}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// AUTH INPUT
// ══════════════════════════════════════════════════════════════════════════════
export function AuthInput({ label, type = "text", value, onChange, placeholder, error, hint, disabled, required, icon }: {
  label: string; type?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; error?: string; hint?: string; disabled?: boolean; required?: boolean; icon?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
        {label}
        {required && <span style={{ color: P }}> *</span>}
      </label>
      <div className="relative">
        {icon && (
          <span
            className="pointer-events-none absolute left-3.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-[13px]"
            style={{ color: "rgba(232,228,240,0.35)", background: "rgba(124,58,237,0.08)" }}
          >
            {icon}
          </span>
        )}
        <input
          type={type}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="au-input w-full rounded-xl border px-3.5 py-3 text-[13px] outline-none"
          style={{
            paddingLeft: icon ? "2.9rem" : undefined,
            background:  "rgba(255,255,255,0.03)",
            borderColor: error ? "rgba(239,57,118,0.5)" : BORDER_STRONG,
            color:       TEXT,
            fontFamily:  "inherit",
            opacity:     disabled ? 0.6 : 1,
          }}
        />
      </div>
      {error && <p className="text-[11px] font-bold" style={{ color: P, animation: "auFadeUp 0.3s ease both" }}>{error}</p>}
      {hint && !error && <p className="text-[10px]" style={{ color: "rgba(232,228,240,0.35)" }}>{hint}</p>}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// AUTH BUTTON
// ══════════════════════════════════════════════════════════════════════════════
export function AuthButton({ children, onClick, disabled, loading, variant = "primary", type = "button" }: {
  children: React.ReactNode; onClick?: () => void; disabled?: boolean;
  loading?: boolean; variant?: "primary" | "ghost"; type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className="au-btn flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[13px] font-bold"
      style={variant === "primary"
        ? {
            background: GRAD,
            color: "#fff",
            border: "none",
            boxShadow: "0 10px 28px rgba(124,58,237,0.3)",
            opacity: disabled || loading ? 0.6 : 1,
            cursor: disabled || loading ? "not-allowed" : "pointer",
          }
        : {
            background: "rgba(124,58,237,0.08)",
            border: `1px solid ${BORDER_STRONG}`,
            color: MUTED_STRONG,
            opacity: disabled || loading ? 0.6 : 1,
            cursor: disabled || loading ? "not-allowed" : "pointer",
          }}
    >
      {loading && (
        <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" style={{ animation: "auSpin 0.9s linear infinite" }}>
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
        </svg>
      )}
      {children}
    </button>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// DIVIDER / LINK / ALERT
// ══════════════════════════════════════════════════════════════════════════════
export function AuthDivider({ text }: { text: string }) {
  return (
    <div className="my-5 flex items-center gap-3">
      <div className="h-px flex-1" style={{ background: BORDER }} />
      <span className="text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: "rgba(232,228,240,0.3)" }}>{text}</span>
      <div className="h-px flex-1" style={{ background: BORDER }} />
    </div>
  );
}

export function AuthLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="au-link font-bold"
      style={{ color: V, textDecoration: "none" }}
      onMouseEnter={(e) => (e.currentTarget.style.color = P)}
      onMouseLeave={(e) => (e.currentTarget.style.color = V)}
    >
      {children}
    </a>
  );
}

export function AlertBox({ type, children }: { type: "error" | "success" | "info"; children: React.ReactNode }) {
  const styles = {
    error:   { bg: "rgba(239,57,118,0.08)", border: "rgba(239,57,118,0.3)",  color: P,       icon: "⚠️" },
    success: { bg: "rgba(34,197,94,0.08)",  border: "rgba(34,197,94,0.3)",   color: "#4ade80", icon: "✅" },
    info:    { bg: "rgba(124,58,237,0.08)", border: "rgba(124,58,237,0.3)",  color: "#a78bfa", icon: "ℹ️" },
  };
  const s = styles[type];
  return (
    <div
      className="flex items-start gap-3 rounded-xl border px-4 py-3"
      style={{ background: s.bg, borderColor: s.border, animation: "auFadeUp 0.4s ease both" }}
    >
      <span
        className="mt-0.5 flex size-7 flex-shrink-0 items-center justify-center rounded-lg border text-[13px]"
        style={{ background: "rgba(255,255,255,0.04)", borderColor: s.border }}
      >
        {s.icon}
      </span>
      <p className="text-[12px] font-semibold leading-snug" style={{ color: s.color }}>{children}</p>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// OTP INPUT — logic unchanged, polished boxes
// ══════════════════════════════════════════════════════════════════════════════
export function OTPInput({ value, onChange, length = 6 }: {
  value: string; onChange: (v: string) => void; length?: number;
}) {
  const digits = value.split("").concat(Array(length).fill("")).slice(0, length);
  const inputRef = React.useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="tel"
        inputMode="numeric"
        maxLength={length}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, length))}
        className="sr-only absolute"
      />
      <div className="flex justify-center gap-2.5" onClick={() => inputRef.current?.focus()}>
        {digits.map((d, i) => (
          <div
            key={i}
            className="au-otp flex size-12 cursor-text items-center justify-center rounded-xl border text-[20px] font-extrabold"
            style={{
              background: d ? "rgba(124,58,237,0.12)" : "rgba(255,255,255,0.03)",
              borderColor: d ? V : BORDER_STRONG,
              color: TEXT,
              boxShadow: i === value.length ? `0 0 0 2px ${V}, 0 0 14px rgba(124,58,237,0.3)` : d ? `0 0 10px rgba(124,58,237,0.15)` : "none",
              animation: d ? "auPopIn 0.25s ease both" : undefined,
            }}
          >
            {d || (i === value.length ? <span style={{ color: V, animation: "auBlink 1s infinite" }}>|</span> : "")}
          </div>
        ))}
      </div>
    </div>
  );
}