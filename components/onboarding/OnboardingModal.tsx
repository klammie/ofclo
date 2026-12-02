"use client";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const CARD = "#121222";
const SURF = "#0c0c18";
const BORDER = "rgba(124,58,237,0.14)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

// ─── Tour steps (unchanged) ───────────────────────────────────────────────────
const STEPS = [
  {
    icon: "👋",
    title: "Welcome to Fanzluv!",
    subtitle: "Your all-in-one fan platform",
    body: "Connect with your favorite creators, unlock exclusive content, earn rewards, and so much more. Let's take a quick tour so you know your way around.",
    cta: "Let's go →",
    color: V,
    bg: "rgba(124,58,237,0.12)",
    border: "rgba(124,58,237,0.3)",
    href: null,
  },
  {
    icon: "🏠",
    title: "Your Feed",
    subtitle: "/dashboard/user/feed",
    body: "This is your home base. See the latest posts from every creator you're subscribed to — photos, videos, exclusive drops — all in one place, in real time.",
    cta: "Got it →",
    color: "#38bdf8",
    bg: "rgba(56,189,248,0.08)",
    border: "rgba(56,189,248,0.25)",
    href: "/dashboard/user/feed",
  },
  {
    icon: "🔍",
    title: "Discover Creators",
    subtitle: "/dashboard/user/discover",
    body: "Find new creators to follow. Browse by category, see trending profiles, and discover exclusive content from creators you'll love.",
    cta: "Got it →",
    color: "#a78bfa",
    bg: "rgba(167,139,250,0.08)",
    border: "rgba(167,139,250,0.25)",
    href: "/dashboard/user/discover",
  },
  {
    icon: "⭐",
    title: "Subscriptions",
    subtitle: "/dashboard/user/subscriptions",
    body: "Manage all your active subscriptions in one place. See renewal dates, message creators directly, and switch between Standard and VIP tiers anytime.",
    cta: "Got it →",
    color: "#fbbf24",
    bg: "rgba(251,191,36,0.08)",
    border: "rgba(251,191,36,0.25)",
    href: "/dashboard/user/subscriptions",
  },
  {
    icon: "🎟️",
    title: "Fan Pass",
    subtitle: "/dashboard/user/fan-pass",
    body: "Complete daily quests, earn XP, level up your Fan Pass and unlock exclusive rewards — badges, mystery boxes, coin boosts, and creator content drops.",
    cta: "Got it →",
    color: "#4ade80",
    bg: "rgba(74,222,128,0.08)",
    border: "rgba(74,222,128,0.25)",
    href: "/dashboard/user/fan-pass",
  },
  {
    icon: "🏅",
    title: "Fan Status",
    subtitle: "Earn XP. Unlock perks.",
    body: "Status XP tracks your activity separately from Fan Pass XP. Earn it as you engage, climb through Explorer, Supporter, Fanatic, and Presidential ranks, and unlock new perks at each tier. Open your status badge in the sidebar to see your progress, rewards, and ways to earn more XP.",
    cta: "Got it →",
    color: "#fbbf24",
    bg: "rgba(251,191,36,0.08)",
    border: "rgba(251,191,36,0.25)",
    href: null,
  },
  {
    icon: "💬",
    title: "Messages",
    subtitle: "/dashboard/user/message",
    body: "DM your favorite creators directly. Send messages, share reactions, and build a real connection — subscribers get priority responses.",
    cta: "Got it →",
    color: "#f472b6",
    bg: "rgba(244,114,182,0.08)",
    border: "rgba(244,114,182,0.25)",
    href: "/dashboard/user/message",
  },
  {
    icon: "💳",
    title: "Wallet",
    subtitle: "/dashboard/user/wallet",
    body: "Add funds, buy coins, and manage your balance. Coins are used to tip creators, buy gifts from the shop, and unlock pay-per-view content.",
    cta: "Got it →",
    color: "#34d399",
    bg: "rgba(52,211,153,0.08)",
    border: "rgba(52,211,153,0.25)",
    href: "/dashboard/user/wallet",
  },
  {
    icon: "🛍️",
    title: "Fan Shop",
    subtitle: "/dashboard/user/shop",
    body: "Spend your coins on gifts for creators, mystery boxes, XP boosters, badges and more. Items you buy go straight into your inventory.",
    cta: "Got it →",
    color: P,
    bg: "rgba(239,57,118,0.08)",
    border: "rgba(239,57,118,0.25)",
    href: "/dashboard/user/shop",
  },
  {
    icon: "🎉",
    title: "You're all set!",
    subtitle: "Time to explore",
    body: "That's everything you need to know to get started. Head to your feed, discover some creators, and start your fan journey. Welcome to Fanzluv!",
    cta: "Start exploring →",
    color: V,
    bg: "rgba(124,58,237,0.12)",
    border: "rgba(124,58,237,0.3)",
    href: "/dashboard/user/feed",
  },
];

// ─── Styles / animations ──────────────────────────────────────────────────────
const OB_STYLES = `
  @keyframes obSlideFwd {
    from { opacity: 0; transform: translateX(32px) scale(0.98); }
    to   { opacity: 1; transform: translateX(0) scale(1); }
  }
  @keyframes obSlideBack {
    from { opacity: 0; transform: translateX(-32px) scale(0.98); }
    to   { opacity: 1; transform: translateX(0) scale(1); }
  }
  @keyframes obFloat {
    0%, 100% { transform: translateY(0) rotate(-3deg); }
    50%      { transform: translateY(-7px) rotate(3deg); }
  }
  @keyframes obRing {
    0%, 100% { transform: scale(1); opacity: 0.35; }
    50%      { transform: scale(1.07); opacity: 0.65; }
  }
  @keyframes obSparkle {
    0%, 100% { opacity: 0.12; transform: scale(0.8) rotate(0deg); }
    50%      { opacity: 0.9;  transform: scale(1.2) rotate(24deg); }
  }
  @keyframes obShimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes obConfetti {
    0%   { transform: translateY(-16px) rotate(0deg); opacity: 1; }
    100% { transform: translateY(480px) rotate(620deg); opacity: 0; }
  }

  .ob-progress { background-size: 200% 100%; animation: obShimmer 2.4s linear infinite; }

  .ob-dot { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
  .ob-dot:hover { transform: scaleY(1.8); }

  .ob-skip { transition: all 0.2s ease; }
  .ob-skip:hover { color: #e8e4f0 !important; border-color: rgba(124,58,237,0.45) !important; }
  .ob-skip:active { transform: scale(0.95); }

  .ob-back { transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1); }
  .ob-back:hover:not(:disabled) { transform: translateX(-2px); border-color: rgba(124,58,237,0.45) !important; color: #e8e4f0 !important; }
  .ob-back:active:not(:disabled) { transform: scale(0.9); }

  .ob-next { position: relative; overflow: hidden; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
  .ob-next::after {
    content: '';
    position: absolute; top: 0; left: -100%;
    width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent);
  }
  .ob-next:hover::after { animation: obShimmer 0.8s ease forwards; }
  .ob-next:hover { transform: translateY(-2px); filter: brightness(1.08); }
  .ob-next:active { transform: translateY(0) scale(0.98); }
  .ob-next .ob-arrow { transition: transform 0.25s ease; }
  .ob-next:hover .ob-arrow { transform: translateX(4px); }

  .ob-kbd {
    rounded: 4px;
    border-radius: 5px;
    border: 1px solid rgba(124,58,237,0.2);
    background: rgba(255,255,255,0.04);
    padding: 1px 5px;
    color: rgba(232,228,240,0.4);
    font-family: inherit;
  }
`;

// ─── Feature tips shown in the highlight strip ────────────────────────────────
function getFeatureTip(step: number): string {
  const tips: Record<number, string> = {
    1: "Scroll through posts, double-tap to like, and tap any post to view it fullscreen.",
    2: "Filter by category, search by name, and subscribe directly from the discover page.",
    3: "Your subscriptions auto-renew monthly. You'll get a reminder 3 days before expiry.",
    4: "Daily quests reset every 24 hours. Complete them to earn XP and level up your Fan Pass.",
    5: "Your status badge in the sidebar opens your rank, XP progress, tier perks, and ways to earn more.",
    6: "Subscribed fans get priority DMs. Some creators offer exclusive chat content too.",
    7: "Coins never expire. Add funds once and spend them across gifts, tips, and PPV content.",
    8: "Gifted items appear on the post for everyone to see. Send gifts from the post itself.",
  };
  return tips[step] ?? "";
}

// ─── Confetti burst (final step celebration) ──────────────────────────────────
function ConfettiBurst() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 32 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.7,
        duration: 1.6 + Math.random() * 1.6,
        width: 5 + Math.random() * 6,
        color: [V, P, "#fbbf24", "#38bdf8", "#4ade80", "#a78bfa"][i % 6],
        rotate: Math.random() * 360,
      })),
    []
  );
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="absolute rounded-[2px]"
          style={{
            left: `${p.left}%`,
            top: -14,
            width: p.width,
            height: p.width * 0.45,
            background: p.color,
            transform: `rotate(${p.rotate}deg)`,
            opacity: 0,
            animation: `obConfetti ${p.duration}s ease-in ${p.delay}s forwards`,
          }}
        />
      ))}
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
interface OnboardingModalProps {
  onComplete: () => void;
}

export function OnboardingModal({ onComplete }: OnboardingModalProps) {
  const router = useRouter();
  const [step, setStep]       = useState(0);
  const [exiting, setExiting] = useState(false);
  const [animDir, setAnimDir] = useState<"forward" | "back">("forward");
  const [visible, setVisible] = useState(false);
  const [completionError, setCompletionError] = useState<string | null>(null);
  const [completionInProgress, setCompletionInProgress] = useState(false);

  const current = STEPS[step];
  const isLast  = step === STEPS.length - 1;
  const isFirst = step === 0;

  // Fade in on mount
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(t);
  }, []);

  const markComplete = useCallback(async () => {
    const response = await fetch("/api/onboarding-complete", { method: "POST" });
    if (!response.ok) {
      throw new Error(`Onboarding completion request failed (${response.status})`);
    }
    router.refresh();
    onComplete();
  }, [onComplete, router]);

  const finishOnboarding = useCallback((afterComplete?: () => void) => {
    if (completionInProgress) return;
    setCompletionInProgress(true);
    setCompletionError(null);
    setExiting(true);
    setTimeout(() => {
      void markComplete()
        .then(() => afterComplete?.())
        .catch((error: unknown) => {
          console.error("Failed to save onboarding completion:", error);
          setCompletionError("We couldn't save your progress. Please try again.");
          setCompletionInProgress(false);
          setExiting(false);
        });
    }, 300);
  }, [completionInProgress, markComplete]);

  const handleNext = useCallback(() => {
    if (completionInProgress) return;
    if (isLast) {
      finishOnboarding(() => router.push("/dashboard/user/feed"));
      return;
    }
    setAnimDir("forward");
    setStep((s) => s + 1);
  }, [completionInProgress, finishOnboarding, isLast, router]);

  const handleBack = useCallback(() => {
    if (isFirst) return;
    setAnimDir("back");
    setStep((s) => s - 1);
  }, [isFirst]);

  const handleSkip = useCallback(() => {
    finishOnboarding(() => router.push("/dashboard/user/feed"));
  }, [finishOnboarding, router]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "Enter") handleNext();
      if (e.key === "ArrowLeft")  handleBack();
      if (e.key === "Escape")     handleSkip();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handleNext, handleBack, handleSkip]);

  const progress = (step / (STEPS.length - 1)) * 100;
  const ctaLabel = current.cta.replace(/\s*→\s*$/, "");

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
      style={{
        background: "rgba(0,0,0,0.92)",
        backdropFilter: "blur(16px)",
        opacity: visible && !exiting ? 1 : 0,
        transition: "opacity 0.3s ease",
      }}
    >
      <style>{OB_STYLES}</style>

      <div
        className="relative flex w-full max-w-md flex-col overflow-hidden rounded-3xl border"
        style={{
          background: CARD,
          borderColor: current.border,
          boxShadow: `0 32px 90px rgba(0,0,0,0.65), 0 0 0 1px ${current.color}18, 0 0 60px ${current.color}22`,
          transform: visible && !exiting ? "scale(1) translateY(0)" : "scale(0.94) translateY(18px)",
          transition:
            "transform 0.35s cubic-bezier(0.175,0.885,0.32,1.275), border-color 0.3s ease, box-shadow 0.3s ease",
          fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif",
        }}
      >
        {/* Confetti on the final step */}
        {isLast && visible && !exiting && <ConfettiBurst />}

        {/* ── Shimmer progress bar ── */}
        <div className="h-1 w-full shrink-0" style={{ background: "rgba(255,255,255,0.05)" }}>
          <div
            className="ob-progress h-full transition-all duration-500 ease-out"
            style={{ width: `${Math.max(progress, 3)}%`, background: GRAD }}
          />
        </div>

        {/* ── Header: dots + counter + skip ── */}
        <div
          className="flex shrink-0 items-center justify-between border-b px-5 py-3.5"
          style={{ borderColor: BORDER, background: SURF }}
        >
          <div className="flex items-center gap-1.5">
            {STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => { setAnimDir(i > step ? "forward" : "back"); setStep(i); }}
                disabled={completionInProgress}
                className="ob-dot rounded-full"
                style={{
                  width: i === step ? 18 : 6,
                  height: 6,
                  background: i === step ? current.color : i < step ? `${current.color}66` : "rgba(255,255,255,0.12)",
                  border: "none",
                  cursor: "pointer",
                }}
                aria-label={`Go to step ${i + 1}`}
              />
            ))}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold tabular-nums" style={{ color: MUTED }}>
              {step + 1} / {STEPS.length}
            </span>
            <button
              onClick={handleSkip}
              disabled={completionInProgress}
              className="ob-skip rounded-lg border px-2.5 py-1 text-[10px] font-bold"
              style={{ background: "transparent", borderColor: BORDER, color: MUTED, cursor: "pointer" }}
            >
              Skip tour
            </button>
          </div>
        </div>

        {/* ── Content (direction-aware slide) ── */}
        <div className="relative flex flex-col items-center gap-4 overflow-hidden px-6 pb-6 pt-7 text-center">
          {/* Step-color glow */}
          <div
            className="pointer-events-none absolute -top-16 left-1/2 size-56 -translate-x-1/2 rounded-full"
            style={{ background: `radial-gradient(circle, ${current.color}26 0%, transparent 70%)` }}
          />
          {/* Twinkling sparkles */}
          <span className="pointer-events-none absolute left-6 top-8 text-[14px]" style={{ animation: "obSparkle 2.2s ease-in-out infinite" }}>✨</span>
          <span className="pointer-events-none absolute right-7 top-14 text-[11px]" style={{ animation: "obSparkle 2.6s ease-in-out infinite 0.7s" }}>✨</span>
          <span className="pointer-events-none absolute bottom-6 left-10 text-[10px]" style={{ animation: "obSparkle 3s ease-in-out infinite 1.2s" }}>✨</span>

          <div
            key={step}
            className="relative z-10 flex flex-col items-center gap-4"
            style={{ animation: `${animDir === "forward" ? "obSlideFwd" : "obSlideBack"} 0.35s cubic-bezier(0.16, 1, 0.3, 1) both` }}
          >
            {/* Floating icon stage */}
            <div
              className="relative flex size-24 items-center justify-center rounded-[28px] border text-[44px]"
              style={{ background: current.bg, borderColor: current.border, boxShadow: `0 10px 36px ${current.color}30` }}
            >
              <span style={{ animation: "obFloat 3s ease-in-out infinite" }}>{current.icon}</span>
              <span
                className="pointer-events-none absolute -inset-1.5 rounded-[32px] border"
                style={{ borderColor: current.border, animation: "obRing 2.6s ease-in-out infinite" }}
              />
            </div>

            {/* Title + subtitle */}
            <div className="flex flex-col gap-1.5">
              <h2 className="text-[22px] font-extrabold leading-tight tracking-[-0.02em]" style={{ color: TEXT }}>
                {current.title}
              </h2>
              {current.subtitle && current.subtitle.startsWith("/") ? (
                <span
                  className="mx-auto rounded-full px-3 py-1 text-[10px] font-bold"
                  style={{ background: `${current.color}18`, color: current.color }}
                >
                  {current.subtitle}
                </span>
              ) : (
                <p className="text-[12px] font-bold" style={{ color: current.color }}>{current.subtitle}</p>
              )}
            </div>

            {/* Body */}
            <p className="text-[13px] leading-relaxed" style={{ color: MUTED }}>{current.body}</p>

            {/* Feature highlight strip */}
            {!isFirst && !isLast && (
              <div
                className="flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left"
                style={{ background: `${current.color}0c`, borderColor: `${current.color}30` }}
              >
                <span className="shrink-0 text-[18px]">{current.icon}</span>
                <p className="text-[11px] font-semibold leading-snug" style={{ color: `${current.color}dd` }}>
                  {getFeatureTip(step)}
                </p>
              </div>
            )}
          </div>
        </div>

        {completionError && (
          <p className="px-5 pt-3 text-center text-xs text-red-400" role="alert">
            {completionError}
          </p>
        )}

        {/* ── Actions ── */}
        <div className="flex shrink-0 items-center gap-3 border-t px-5 py-4" style={{ borderColor: BORDER, background: SURF }}>
          <button
            onClick={handleBack}
            disabled={isFirst || completionInProgress}
            className="ob-back flex size-10 shrink-0 items-center justify-center rounded-xl border"
            style={{
              background: "transparent",
              borderColor: isFirst ? "transparent" : BORDER,
              color: isFirst ? "transparent" : MUTED,
              cursor: isFirst ? "default" : "pointer",
            }}
            aria-label="Previous step"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={handleNext}
            disabled={completionInProgress}
            className="ob-next flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-[13px] font-extrabold text-white"
            style={{
              background: `linear-gradient(135deg, ${current.color}, ${isLast ? P : `${current.color}cc`})`,
              boxShadow: `0 8px 24px ${current.color}40`,
              border: "none",
              cursor: completionInProgress ? "wait" : "pointer",
            }}
          >
            <span>{isLast ? "🎉 " : ""}{ctaLabel}</span>
            <svg className="ob-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>

        {/* ── Keyboard hints ── */}
        <div className="flex items-center justify-center gap-1.5 pb-3.5 text-[9px] font-bold" style={{ color: "rgba(232,228,240,0.22)" }}>
          <kbd className="ob-kbd">←</kbd>
          <kbd className="ob-kbd">→</kbd>
          <span>to navigate</span>
          <span style={{ color: "rgba(232,228,240,0.12)" }}>·</span>
          <kbd className="ob-kbd">Esc</kbd>
          <span>to skip</span>
        </div>
      </div>
    </div>
  );
}