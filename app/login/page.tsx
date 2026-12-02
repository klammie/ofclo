"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { PasswordInput, AlertBox } from "@/components/auth/AuthUi";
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

// ─── Testimonials ─────────────────────────────────────────────────────────────
const TESTIMONIALS = [
  {
    quote: "Fanzluv changed how I connect with my fans. The Fan Pass system keeps them coming back every day.",
    handle: "@krelle26",
    subs: "0.8k subscribers",
    initial: "K",
    avatar: GRAD,
  },
  {
    quote: "I earned more in one Fan Pass season than my last three months of ad revenue. My top fans finally feel like they get something real.",
    handle: "@honey.milf",
    subs: "4.4k subscribers",
    initial: "H",
    avatar: "linear-gradient(135deg, #ef3976, #f59e0b)",
  },
  {
    quote: "The daily quests keep my community active every single day. My engagement is up 3x since I switched to Fanzluv.",
    handle: "@candidcupcakes",
    subs: "2.1k subscribers",
    initial: "C",
    avatar: "linear-gradient(135deg, #38bdf8, #7c3aed)",
  },
  {
    quote: "Setting up my page took five minutes. They handle everything inbetween — I just focus on creating.",
    handle: "@emily_exotic",
    subs: "5.6k subscribers",
    initial: "E",
    avatar: "linear-gradient(135deg, #f59e0b, #ef3976)",
  },
  {
    quote: "My VIP members actually feel appreciated now. The platform makes it easy to reward loyalty without adding more work.",
    handle: "@bree2busty",
    subs: "7k subscribers",
    initial: "B",
    avatar: "linear-gradient(135deg, #22c55e, #7c3aed)",
  },
  {
    quote: "Fanzluv helped me turn casual followers into a real paying community. The conversion is noticeably better than my old setup.",
    handle: "@kera_love12",
    subs: "4.5k subscribers",
    initial: "K",
    avatar: "linear-gradient(135deg, #f97316, #ef3976)",
  },
  {
    quote: "The shop and rewards keep fans engaged long after they initial subscribe. I finally have a repeatable system for retention.",
    handle: "@evieclips",
    subs: "7.3k subscribers",
    initial: "E",
    avatar: "linear-gradient(135deg, #a78bfa, #38bdf8)",
  },
  {
    quote: "What used to feel scattered now feels premium. Fans know where to join, what rewards are available, and how to support me.",
    handle: "@saucynatt",
    subs: "2.8k subscribers",
    initial: "S",
    avatar: "linear-gradient(135deg, #4ade80, #14b8a6)",
  },
  {
    quote: "I stopped worrying about tools and started focusing on content. Fanzluv gives me everything my community needs in one place.",
    handle: "@meka.makes",
    subs: "6.4k subscribers",
    initial: "M",
    avatar: "linear-gradient(135deg, #ec4899, #8b5cf6)",
  },
  {
    quote: "The creator dashboard is clear, elegant, and motivating. Every feature feels built for growth instead of clutter.",
    handle: "@pimpingIIeasy",
    subs: "1.4k subscribers",
    initial: "P",
    avatar: "linear-gradient(135deg, #06b6d4, #7c3aed)",
  },
  {
    quote: "My top supporters have become a true inner circle. The Fan Pass experience feels personal, premium, and easy to maintain.",
    handle: "@cali.mia",
    subs: "9.2k subscribers",
    initial: "C",
    avatar: "linear-gradient(135deg, #facc15, #f97316)",
  },
  {
    quote: "I was able to launch my own creator hub in a weekend. The onboarding process made it easy to start earning faster.",
    handle: "@ms.peachy",
    subs: "3.1k subscribers",
    initial: "M",
    avatar: "linear-gradient(135deg, #38bdf8, #22c55e)",
  },
  {
    quote: "The rewards system keeps fans active without feeling pushy. My community feels more involved and more loyal than ever.",
    handle: "@cherry.puff",
    subs: "1.6k subscribers",
    initial: "C",
    avatar: "linear-gradient(135deg, #ef3976, #a78bfa)",
  },
  {
    quote: "Fanzluv gave me a place to monetize my work without losing the personal connection I care about most.",
    handle: "@ebony.goddess",
    subs: "8.8k subscribers",
    initial: "E",
    avatar: "linear-gradient(135deg, #14b8a6, #7c3aed)",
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
  @keyframes testimonialIn {
    from { opacity: 0; transform: translateY(10px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes pulse-ring {
    0% { box-shadow: 0 0 0 0 rgba(124,58,237,0.3); }
    70% { box-shadow: 0 0 0 8px rgba(124,58,237,0); }
    100% { box-shadow: 0 0 0 0 rgba(124,58,237,0); }
  }
  @keyframes float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-8px); }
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

  .testimonial-card {
    animation: testimonialIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .logo-glow {
    animation: pulse-ring 3s ease-in-out infinite;
  }
`;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [tIndex, setTIndex] = useState(0);
  const [tPaused, setTPaused] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (tPaused) return;
    const id = setInterval(() => setTIndex((i) => (i + 1) % TESTIMONIALS.length), 5000);
    return () => clearInterval(id);
  }, [tPaused, tIndex]);

  async function handleLogin() {
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await authClient.signIn.email({ email, password, callbackURL: "/dashboard" });
      if (result.error) {
        setError(result.error.message ?? "Invalid email or password.");
        return;
      }
      if ((result as any)?.twoFactorRedirect) {
        router.push("/two-factor");
      } else {
        router.push("/dashboard");
      }
    } catch (e: any) {
      setError(e.message ?? "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    await authClient.signIn.social({ provider: "google", callbackURL: "/dashboard" });
  }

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

        {/* Centre copy */}
        <div className="relative z-10">
          <h2
            className="animate-fade-in-left mb-5 text-[40px] font-extrabold leading-[1.12] tracking-[-0.02em]"
            style={{ color: TEXT, animationDelay: "0.2s" }}
          >
            Welcome back to
            <br />
            <span
              style={{
                background: GRAD,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              your community
            </span>
          </h2>
          <p
            className="animate-fade-in-left text-[15px] leading-[1.75]"
            style={{ color: MUTED, animationDelay: "0.35s" }}
          >
            Your fans are waiting. Pick up right where
            <br />
            you left off.
          </p>

          {/* Stats row */}
          <div className="animate-fade-in-left mt-10 flex gap-10" style={{ animationDelay: "0.5s" }}>
            {[
              ["400+", "Creators"],
              ["20K+", "Fans"],
              ["$800K+", "Paid Out"],
            ].map(([num, label]) => (
              <div key={label}>
                <p className="text-[24px] font-extrabold tracking-tight" style={{ color: TEXT }}>
                  {num}
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: MUTED }}>
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Testimonial */}
        <div
          className="relative z-10 min-h-40 cursor-default"
          onMouseEnter={() => setTPaused(true)}
          onMouseLeave={() => setTPaused(false)}
        >
          <div
            className="relative rounded-2xl border p-6"
            style={{
              background: "rgba(255,255,255,0.03)",
              borderColor: BORDER,
              backdropFilter: "blur(12px)",
            }}
          >
            {TESTIMONIALS.map((t, i) => (
              <div
                key={t.handle}
                className="absolute inset-0 flex flex-col p-6 transition-all duration-500"
                style={{
                  opacity: i === tIndex ? 1 : 0,
                  transform: i === tIndex ? "translateY(0)" : "translateY(8px)",
                  pointerEvents: i === tIndex ? "auto" : "none",
                }}
                aria-hidden={i !== tIndex}
              >
                <p className="text-[13px] leading-[1.75]" style={{ color: MUTED_STRONG }}>
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-md"
                    style={{ background: t.avatar }}
                  >
                    {t.initial}
                  </div>
                  <div>
                    <p className="text-[12px] font-bold" style={{ color: TEXT }}>
                      {t.handle}
                    </p>
                    <p className="text-[11px]" style={{ color: MUTED }}>
                      {t.subs}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {/* Dots */}
            <div className="absolute bottom-5 right-5 flex items-center gap-2">
              {TESTIMONIALS.map((t, i) => (
                <button
                  key={t.handle}
                  onClick={() => setTIndex(i)}
                  aria-label={`Show testimonial ${i + 1}`}
                  className="rounded-full transition-all duration-400"
                  style={{
                    width: i === tIndex ? 18 : 6,
                    height: 6,
                    background: i === tIndex ? GRAD : "rgba(232,228,240,0.15)",
                    cursor: "pointer",
                    border: "none",
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex-1 flex items-center justify-center px-6 py-14 sm:px-12">
        <div className="w-full max-w-100">
          {/* Mobile logo */}
          <div className="animate-fade-in mb-10 flex items-center gap-2 lg:hidden">
            <Image src="/fanzluv-logo.png" alt="" width={44} height={32} className="h-auto w-11 shrink-0 object-contain" />
            <span className="text-[18px] font-bold tracking-tight" style={{ color: TEXT }}>
              Fanzluv
            </span>
          </div>

          {/* Heading */}
          <div className="animate-fade-in-up mb-9" style={{ animationDelay: "0.1s" }}>
            <h1 className="text-[28px] font-extrabold tracking-[-0.02em] leading-tight" style={{ color: TEXT }}>
              Welcome back
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed" style={{ color: MUTED }}>
              Sign in to your account to continue
            </p>
          </div>

          {/* Google button */}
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
            Continue with Google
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

          {/* Email field */}
          <div className="animate-fade-in-up mb-5 flex flex-col gap-2" style={{ animationDelay: "0.25s" }}>
            <label
              className="text-[11px] font-bold uppercase tracking-[0.14em]"
              style={{ color: MUTED }}
            >
              Email Address <span style={{ color: P }}>*</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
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

          {/* Password field */}
          <div className="animate-fade-in-up mb-2 flex flex-col gap-2" style={{ animationDelay: "0.3s" }}>
            <PasswordInput
              label="Password"
              value={password}
              onChange={setPassword}
              placeholder="Your password"
              required
            />
          </div>

          {/* Forgot password */}
          <div className="animate-fade-in-up mb-7 flex justify-end" style={{ animationDelay: "0.35s" }}>
            <Link
              href="/forgot-password"
              className="link-hover text-[12px] font-bold"
              style={{ color: V, textDecoration: "none", opacity: 0.85 }}
            >
              Forgot password?
            </Link>
          </div>

          {/* Submit */}
          <button
            onClick={handleLogin}
            disabled={loading || !email || !password}
            className="btn-submit animate-fade-in-up w-full rounded-xl py-4 text-[14px] font-bold text-white flex items-center justify-center gap-2.5"
            style={{
              background: loading || !email || !password ? "rgba(124,58,237,0.25)" : GRAD,
              boxShadow: loading || !email || !password ? "none" : "0 12px 32px rgba(124,58,237,0.25)",
              opacity: loading ? 0.7 : 1,
              cursor: loading || !email || !password ? "not-allowed" : "pointer",
              border: "none",
              animationDelay: "0.4s",
            }}
          >
            {loading && (
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            )}
            {loading ? "Signing in…" : "Sign In"}
          </button>

          {/* Sign up link */}
          <p className="animate-fade-in-up mt-7 text-center text-[13px]" style={{ color: MUTED, animationDelay: "0.45s" }}>
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="link-hover font-bold" style={{ color: V, textDecoration: "none", opacity: 0.85 }}>
              Sign up free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}