"use client";
// components/status/StatusModal.tsx
import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const CARD = "#121222";
const SURF = "#0c0c18";
const BORDER = "rgba(124,58,237,0.12)";
const BORDER_STRONG = "rgba(124,58,237,0.22)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";
const MUTED_STRONG = "rgba(232,228,240,0.75)";

// ─── Status tiers ─────────────────────────────────────────────────────────────
export const STATUS_TIERS = [
  {
    id: "explorer",
    label: "Explorer",
    emoji: "🧭",
    icon: "◆",
    color: "#38bdf8",
    glow: "rgba(56,189,248,0.35)",
    bg: "rgba(56,189,248,0.1)",
    border: "rgba(56,189,248,0.3)",
    minXp: 0,
    maxXp: 2000,
    perks: [
      "Access to the Fan Shop",
      "Explorer profile badge",
      "Daily login bonus coins",
      "Standard mystery boxes",
      "Basic leaderboard access",
    ],
  },
  {
    id: "supporter",
    label: "Supporter",
    emoji: "💙",
    icon: "◆",
    color: "#a78bfa",
    glow: "rgba(167,139,250,0.4)",
    bg: "rgba(167,139,250,0.1)",
    border: "rgba(167,139,250,0.3)",
    minXp: 2000,
    maxXp: 8000,
    perks: [
      "Supporter profile badge + glow",
      "10% coin bonus on purchases",
      "Rare mystery boxes unlocked",
      "Early access to limited items",
      "Priority DM queue",
    ],
  },
  {
    id: "fanatic",
    label: "Fanatic",
    emoji: "🔥",
    icon: "◆",
    color: "#ef3976",
    glow: "rgba(239,57,118,0.45)",
    bg: "rgba(239,57,118,0.1)",
    border: "rgba(239,57,118,0.3)",
    minXp: 8000,
    maxXp: 20000,
    perks: [
      "Fanatic animated flame badge",
      "25% coin bonus on everything",
      "Epic mystery boxes unlocked",
      "Free streak freeze every month",
      "VIP Fan Pass discount (20%)",
      "Monthly exclusive content drop",
      "Custom status emoji",
    ],
  },
  {
    id: "presidential",
    label: "Presidential",
    emoji: "👑",
    icon: "♦",
    color: "#fbbf24",
    glow: "rgba(251,191,36,0.5)",
    bg: "rgba(251,191,36,0.12)",
    border: "rgba(251,191,36,0.4)",
    minXp: 20000,
    maxXp: Infinity,
    perks: [
      "Presidential crown badge + particle effect",
      "50% coin bonus — maximum tier",
      "All mystery boxes + exclusive drops",
      "Free VIP Fan Pass every season",
      "Monthly 1-on-1 creator access",
      "Presidential-only exclusive content",
      "Featured on Leaderboard",
      "Lifetime discount on all purchases",
    ],
  },
];

// ─── XP action table ──────────────────────────────────────────────────────────
const XP_ACTIONS = [
  { icon: "📅", label: "Subscribe to a Creator (Monthly)",       xp: 100,  category: "subscriptions" },
  { icon: "📆", label: "Subscribe to a Creator (3 Months)",      xp: 350,  category: "subscriptions" },
  { icon: "🗓️", label: "Subscribe to a Creator (Yearly)",        xp: 1500, category: "subscriptions" },
  { icon: "⭐", label: "Purchase Fan Pass (Current Season)",     xp: 200,  category: "fanpass" },
  { icon: "💎", label: "Purchase VIP Fan Pass (Season)",         xp: 500,  category: "fanpass" },
  { icon: "🗓️", label: "Purchase VIP Fan Pass (3 Month Bundle)", xp: 1200, category: "fanpass" },
  { icon: "👑", label: "Purchase VIP Fan Pass (Yearly Bundle)",  xp: 3000, category: "fanpass" },
  { icon: "🔗", label: "Bundle VIP Fan Pass + Creator Account",  xp: 2000, category: "fanpass" },
  { icon: "💰", label: "Purchase Coins (any amount)",            xp: 50,   category: "coins" },
  { icon: "💰", label: "Purchase Coins (large bundle)",          xp: 300,  category: "coins" },
  { icon: "🏦", label: "Deposit Funds (any amount)",             xp: 75,   category: "deposit" },
  { icon: "🏦", label: "Deposit Funds ($50+)",                   xp: 400,  category: "deposit" },
  { icon: "🛍️", label: "Purchase Item in Shop",                  xp: 25,   category: "shop" },
  { icon: "🎁", label: "Purchase Mystery Box",                   xp: 40,   category: "shop" },
  { icon: "🎯", label: "Complete Fan Pass Quest",                xp: 10,   category: "activity" },
  { icon: "🔥", label: "Maintain 7-day Login Streak",            xp: 50,   category: "activity" },
];

const ACTION_CATEGORIES = [
  { id: "all",           label: "All",           icon: "⚡" },
  { id: "subscriptions", label: "Subscriptions", icon: "📅" },
  { id: "fanpass",       label: "Fan Pass",      icon: "🎟️" },
  { id: "coins",         label: "Coins",         icon: "💰" },
  { id: "deposit",       label: "Deposits",      icon: "🏦" },
  { id: "shop",          label: "Shop",          icon: "🛍️" },
  { id: "activity",      label: "Activity",      icon: "🎯" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
export function getTierFromXp(xp: number) {
  return [...STATUS_TIERS].reverse().find((t) => xp >= t.minXp) ?? STATUS_TIERS[0];
}
export function getNextTier(current: (typeof STATUS_TIERS)[number]) {
  const idx = STATUS_TIERS.findIndex((t) => t.id === current.id);
  return STATUS_TIERS[idx + 1] ?? null;
}
function getTierProgress(xp: number, tier: (typeof STATUS_TIERS)[number]) {
  if (tier.maxXp === Infinity) return 100;
  const range = tier.maxXp - tier.minXp;
  const earned = xp - tier.minXp;
  return Math.min(100, Math.round((earned / range) * 100));
}
function fmt(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const SM_STYLES = `
  @keyframes smFadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes smPopIn {
    from { opacity: 0; transform: scale(0.94) translateY(12px); }
    to   { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes smFadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes smFloat {
    0%, 100% { transform: translateY(0); }
    50%      { transform: translateY(-5px); }
  }
  @keyframes smShimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes smCheck {
    0%   { transform: scale(0); }
    60%  { transform: scale(1.3); }
    100% { transform: scale(1); }
  }
  @keyframes smPulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.5; }
  }

  .sm-card { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
  .sm-card:hover { transform: translateY(-2px); box-shadow: 0 12px 32px rgba(0,0,0,0.3); }

  .sm-row { transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); }
  .sm-row:hover { transform: translateX(3px); background: rgba(124,58,237,0.06) !important; }

  .sm-pill { transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1); }
  .sm-pill:hover { transform: translateY(-1px); }
  .sm-pill:active { transform: scale(0.96); }

  .sm-tab { transition: color 0.25s ease, background 0.25s ease; }
  .sm-tab:hover { color: rgba(232,228,240,0.85); background: rgba(124,58,237,0.04); }
  .sm-tab:active { transform: scale(0.97); }

  .sm-close { transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); }
  .sm-close:hover { transform: scale(1.08); background: rgba(255,255,255,0.1) !important; }
  .sm-close:active { transform: scale(0.92); }

  .sm-bar-fill { background-size: 200% 100%; animation: smShimmer 2.8s linear infinite; }
  .sm-chevron { transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
`;

// ─── Count-up hook ────────────────────────────────────────────────────────────
function useCountUp(target: number, duration = 900): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf: number;
    const start = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

// ─── Tier emblem chip ─────────────────────────────────────────────────────────
function TierEmblem({ tier, size = 40, float = false }: {
  tier: (typeof STATUS_TIERS)[number];
  size?: number;
  float?: boolean;
}) {
  return (
    <div
      className="flex flex-shrink-0 items-center justify-center rounded-2xl border"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.48,
        background: tier.bg,
        borderColor: tier.border,
        boxShadow: `0 0 14px ${tier.glow}`,
        animation: float ? "smFloat 3.5s ease-in-out infinite" : undefined,
      }}
    >
      {tier.emoji}
    </div>
  );
}

// ─── OVERVIEW TAB ─────────────────────────────────────────────────────────────
function OverviewTab({ xp, tier, nextTier, progress }: {
  xp: number;
  tier: (typeof STATUS_TIERS)[number];
  nextTier: (typeof STATUS_TIERS)[number] | null;
  progress: number;
}) {
  const counted = useCountUp(xp);
  const [barOn, setBarOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setBarOn(true), 200);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="flex flex-col gap-5">
      {/* Hero card */}
      <div
        className="relative overflow-hidden rounded-2xl border p-5"
        style={{
          background: `linear-gradient(145deg, ${tier.bg}, rgba(12,12,24,0.95))`,
          borderColor: tier.border,
          boxShadow: `0 0 32px ${tier.glow}`,
        }}
      >
        <div
          className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full"
          style={{ background: `radial-gradient(circle, ${tier.glow} 0%, transparent 70%)` }}
        />
        <div className="relative z-10 flex items-center gap-4">
          <TierEmblem tier={tier} size={56} float />
          <div className="flex-1 min-w-0">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: tier.color }}>
              Current Status
            </p>
            <h3 className="text-[22px] font-extrabold leading-none tracking-tight" style={{ color: TEXT }}>
              {tier.label}
            </h3>
            <p className="mt-1.5 text-[12px] tabular-nums" style={{ color: MUTED }}>
              {counted.toLocaleString()} XP total earned
            </p>
          </div>
        </div>

        {/* XP progress */}
        {nextTier && (
          <div className="relative z-10 mt-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold tabular-nums" style={{ color: MUTED }}>
                {fmt(xp - tier.minXp)} / {fmt(tier.maxXp - tier.minXp)} XP
              </span>
              <span className="text-[10px] font-extrabold tabular-nums" style={{ color: tier.color }}>
                {progress}% to {nextTier.label}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
              <div
                className="sm-bar-fill relative h-full rounded-full transition-all duration-1000 ease-out"
                style={{
                  width: barOn ? `${progress}%` : "0%",
                  backgroundImage: `linear-gradient(90deg, ${tier.color}, ${nextTier.color}, ${tier.color})`,
                  boxShadow: `0 0 10px ${tier.glow}`,
                }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px]">{tier.emoji}</span>
                <span className="text-[9px] font-bold" style={{ color: tier.color }}>{tier.label}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-bold" style={{ color: nextTier.color }}>{nextTier.label}</span>
                <span className="text-[11px]">{nextTier.emoji}</span>
              </div>
            </div>
          </div>
        )}

        {tier.id === "presidential" && (
          <div className="relative z-10 mt-4 text-center">
            <p className="text-[13px] font-extrabold" style={{ color: tier.color, animation: "smPulse 2.4s ease-in-out infinite" }}>
              🔥 Maximum status reached — you are a Legend!
            </p>
          </div>
        )}
      </div>

      {/* XP needed */}
      {nextTier && (
        <div
          className="sm-card flex items-center gap-3.5 rounded-2xl border px-4 py-3.5"
          style={{ background: "rgba(255,255,255,0.02)", borderColor: BORDER, animation: "smFadeUp 0.4s ease 0.1s both" }}
        >
          <TierEmblem tier={nextTier} size={38} />
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-bold" style={{ color: TEXT }}>
              {fmt(tier.maxXp - xp)} XP to {nextTier.label}
            </p>
            <p className="mt-0.5 text-[10px]" style={{ color: MUTED }}>
              Subscribe yearly or grab the VIP Fan Pass to rank up fast
            </p>
          </div>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={nextTier.color} strokeWidth="2.5" strokeLinecap="round" className="flex-shrink-0">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </div>
      )}

      {/* Current perks */}
      <div>
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
          Your Current Perks
        </p>
        <div className="flex flex-col gap-2.5">
          {tier.perks.slice(0, 4).map((perk, i) => (
            <div key={perk} className="flex items-center gap-2.5" style={{ animation: `smFadeUp 0.4s ease ${0.06 * i}s both` }}>
              <span
                className="flex size-5 flex-shrink-0 items-center justify-center rounded-full border"
                style={{ background: tier.bg, borderColor: tier.border }}
              >
                <svg
                  width="10" height="10" viewBox="0 0 24 24" fill="none"
                  stroke={tier.color} strokeWidth="3" strokeLinecap="round"
                  style={{ animation: `smCheck 0.4s cubic-bezier(0.175,0.885,0.32,1.275) ${0.15 + 0.06 * i}s both` }}
                >
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </span>
              <p className="text-[12px]" style={{ color: MUTED_STRONG }}>{perk}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── RANKS TAB (expandable cards) ─────────────────────────────────────────────
function RanksTab({ xp }: { xp: number }) {
  const currentTier = getTierFromXp(xp);
  const [expanded, setExpanded] = useState<string | null>(currentTier.id);

  return (
    <div className="flex flex-col gap-3">
      <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
        All Status Ranks
      </p>
      {STATUS_TIERS.map((tier, i) => {
        const isCurrent  = tier.id === currentTier.id;
        const isUnlocked = xp >= tier.minXp;
        const isOpen     = expanded === tier.id;
        const progress   = isCurrent ? getTierProgress(xp, tier) : 0;

        return (
          <button
            key={tier.id}
            onClick={() => setExpanded(isOpen ? null : tier.id)}
            className="sm-card w-full rounded-2xl border p-4 text-left"
            style={{
              background: isCurrent ? tier.bg : "rgba(255,255,255,0.02)",
              borderColor: isCurrent ? tier.border : isOpen ? `${tier.color}45` : BORDER,
              opacity: !isUnlocked ? 0.55 : 1,
              cursor: "pointer",
              animation: `smFadeUp 0.4s ease ${i * 0.05}s both`,
            }}
          >
            <div className="flex items-center gap-3">
              <TierEmblem tier={tier} size={40} float={isCurrent} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-[13px] font-extrabold tracking-tight" style={{ color: isCurrent ? tier.color : TEXT }}>
                    {tier.label}
                  </p>
                  {isCurrent && (
                    <span
                      className="rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em]"
                      style={{ background: tier.bg, color: tier.color, borderColor: tier.border, animation: "smPulse 2.4s ease-in-out infinite" }}
                    >
                      Current
                    </span>
                  )}
                  {isUnlocked && !isCurrent && (
                    <span className="rounded-full px-2 py-0.5 text-[8px] font-bold" style={{ background: "rgba(34,197,94,0.1)", color: "#4ade80" }}>
                      ✓ Unlocked
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[10px] tabular-nums" style={{ color: MUTED }}>
                  {tier.maxXp === Infinity ? `${fmt(tier.minXp)}+ XP` : `${fmt(tier.minXp)} – ${fmt(tier.maxXp)} XP`}
                </p>
                {isCurrent && tier.maxXp !== Infinity && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.1)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${progress}%`, background: `linear-gradient(90deg, ${tier.color}, ${STATUS_TIERS[i + 1]?.color ?? tier.color})` }}
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-shrink-0 flex-col items-end gap-1.5">
                <div className="text-right">
                  <p className="text-[11px] font-extrabold tabular-nums" style={{ color: tier.color }}>{tier.perks.length}</p>
                  <p className="text-[9px]" style={{ color: MUTED }}>perks</p>
                </div>
                <svg
                  className="sm-chevron"
                  width="12" height="12" viewBox="0 0 24 24" fill="none"
                  stroke={MUTED} strokeWidth="2.5" strokeLinecap="round"
                  style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0deg)" }}
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>
            </div>

            {/* Expandable perks */}
            {isOpen && (
              <div className="mt-3.5 flex flex-col gap-2 border-t pt-3.5" style={{ borderColor: "rgba(255,255,255,0.07)", animation: "smFadeUp 0.3s ease both" }}>
                {tier.perks.map((perk, pi) => (
                  <div key={perk} className="flex items-center gap-2" style={{ animation: `smFadeUp 0.3s ease ${0.03 * pi}s both` }}>
                    <span className="size-1.5 flex-shrink-0 rounded-full" style={{ background: isUnlocked ? tier.color : "rgba(255,255,255,0.2)" }} />
                    <p className="text-[11px]" style={{ color: isUnlocked ? MUTED_STRONG : MUTED }}>{perk}</p>
                  </div>
                ))}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─── EARN TAB ─────────────────────────────────────────────────────────────────
function EarnTab() {
  const [activeCategory, setCategory] = useState("all");
  const filtered = XP_ACTIONS.filter((a) => activeCategory === "all" || a.category === activeCategory);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
        How to Earn Status XP
      </p>

      {/* Category pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-2">
        {ACTION_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setCategory(cat.id)}
            className="sm-pill flex flex-shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold whitespace-nowrap"
            style={activeCategory === cat.id
              ? { background: GRAD, color: "#fff", border: "1px solid transparent", boxShadow: "0 4px 14px rgba(124,58,237,0.3)", cursor: "pointer" }
              : { background: "rgba(255,255,255,0.02)", borderColor: BORDER_STRONG, color: MUTED, cursor: "pointer" }}
          >
            <span>{cat.icon}</span> {cat.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {filtered
          .sort((a, b) => b.xp - a.xp)
          .map((action, i) => {
            const xpColor = action.xp >= 1000 ? "#fbbf24" : action.xp >= 300 ? "#a78bfa" : action.xp >= 100 ? "#38bdf8" : P;
            return (
              <div
                key={action.label}
                className="sm-row flex items-center gap-3 rounded-xl border px-4 py-3"
                style={{ background: "rgba(255,255,255,0.02)", borderColor: BORDER, animation: `smFadeUp 0.35s ease ${Math.min(i, 10) * 0.03}s both` }}
              >
                <span className="flex size-8 flex-shrink-0 items-center justify-center rounded-lg border text-[15px]" style={{ background: `${xpColor}0c`, borderColor: `${xpColor}1e` }}>
                  {action.icon}
                </span>
                <p className="flex-1 text-[12px]" style={{ color: MUTED_STRONG }}>{action.label}</p>
                <div className="flex-shrink-0 text-right">
                  <p className="text-[13px] font-extrabold tabular-nums" style={{ color: xpColor }}>+{fmt(action.xp)}</p>
                  <p className="text-[9px] font-bold" style={{ color: MUTED }}>XP</p>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

// ─── PERKS TAB ────────────────────────────────────────────────────────────────
function PerksTab({ xp }: { xp: number }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
        Status Perks — All Tiers
      </p>
      {STATUS_TIERS.map((tier, i) => {
        const isUnlocked = xp >= tier.minXp;
        return (
          <div
            key={tier.id}
            className="sm-card overflow-hidden rounded-2xl border"
            style={{
              borderColor: isUnlocked ? tier.border : BORDER,
              opacity: isUnlocked ? 1 : 0.5,
              animation: `smFadeUp 0.4s ease ${i * 0.06}s both`,
            }}
          >
            {/* Tier header */}
            <div className="flex items-center gap-3 px-4 py-3" style={{ background: isUnlocked ? tier.bg : "rgba(255,255,255,0.02)" }}>
              <TierEmblem tier={tier} size={34} />
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-extrabold tracking-tight" style={{ color: isUnlocked ? tier.color : MUTED }}>
                  {tier.label}
                </p>
                <p className="text-[9px] tabular-nums" style={{ color: MUTED }}>
                  {tier.minXp === 0 ? "Starting rank" : `${fmt(tier.minXp)} XP required`}
                </p>
              </div>
              {!isUnlocked && (
                <div className="flex size-6 items-center justify-center rounded-full text-[11px]" style={{ background: "rgba(255,255,255,0.06)" }}>
                  🔒
                </div>
              )}
              {isUnlocked && (
                <div
                  className="flex size-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ background: tier.color, animation: "smCheck 0.4s cubic-bezier(0.175,0.885,0.32,1.275) both" }}
                >
                  ✓
                </div>
              )}
            </div>
            {/* Perks */}
            <div className="flex flex-col gap-2 px-4 py-3" style={{ background: "rgba(255,255,255,0.02)" }}>
              {tier.perks.map((perk) => (
                <div key={perk} className="flex items-center gap-2.5">
                  <span className="size-1.5 flex-shrink-0 rounded-full" style={{ background: isUnlocked ? tier.color : "rgba(255,255,255,0.2)" }} />
                  <p className="text-[11px]" style={{ color: isUnlocked ? MUTED_STRONG : MUTED }}>{perk}</p>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── STATUS MODAL ─────────────────────────────────────────────────────────────
type ModalTab = "overview" | "ranks" | "earn" | "perks";

interface StatusModalProps {
  xp?: number;
  onClose: () => void;
}

export default function StatusModal({ xp = 0, onClose }: StatusModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>("overview");
  const xpValue  = Number.isFinite(xp) ? xp : 0;
  const tier     = getTierFromXp(xpValue);
  const nextTier = getNextTier(tier);
  const progress = getTierProgress(xpValue, tier);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const TABS: { id: ModalTab; label: string; icon: string }[] = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "ranks",    label: "Ranks",    icon: "🏆" },
    { id: "earn",     label: "Earn XP",  icon: "⚡" },
    { id: "perks",    label: "Perks",    icon: "🎁" },
  ];
  const activeIdx = TABS.findIndex((t) => t.id === activeTab);

  // ── PORTAL: escapes any transformed ancestor so it always centers ──
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.86)", backdropFilter: "blur(12px)", animation: "smFadeIn 0.25s ease both" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <style>{SM_STYLES}</style>

      <div
        className="flex w-full max-w-lg flex-col overflow-hidden rounded-3xl border"
        style={{
          background: CARD,
          borderColor: tier.border,
          boxShadow: `0 0 60px ${tier.glow}, 0 28px 80px rgba(0,0,0,0.6)`,
          maxHeight: "min(90vh, 720px)",
          animation: "smPopIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both",
        }}
      >
        {/* Gradient accent bar */}
        <div className="h-[3px] flex-shrink-0" style={{ background: `linear-gradient(90deg, ${tier.color}, ${nextTier?.color ?? P})` }} />

        {/* Header */}
        <div className="flex flex-shrink-0 items-center gap-3.5 border-b px-5 py-4" style={{ borderColor: BORDER, background: SURF }}>
          <TierEmblem tier={tier} size={44} float />
          <div className="flex-1 min-w-0">
            <h2 className="text-[16px] font-extrabold tracking-tight" style={{ color: TEXT }}>Fan Status</h2>
            <p className="text-[11px] font-bold tabular-nums" style={{ color: tier.color }}>
              {tier.label} · {xpValue.toLocaleString()} XP
            </p>
          </div>
          <button
            onClick={onClose}
            className="sm-close flex size-8 items-center justify-center rounded-xl text-[12px]"
            style={{ background: "rgba(255,255,255,0.05)", color: MUTED, border: `1px solid ${BORDER}`, cursor: "pointer" }}
          >
            ✕
          </button>
        </div>

        {/* Tab bar with sliding indicator */}
        <div className="relative flex flex-shrink-0 border-b" style={{ borderColor: BORDER, background: SURF }}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="sm-tab flex flex-1 flex-col items-center gap-1 py-2.5 text-[9px] font-bold uppercase tracking-[0.14em]"
              style={activeTab === tab.id
                ? { color: TEXT, background: "rgba(124,58,237,0.07)", cursor: "pointer" }
                : { color: MUTED, cursor: "pointer" }}
            >
              <span className="text-[15px]">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
          {/* Sliding gradient indicator */}
          <div
            className="absolute bottom-0 h-[2px] transition-all duration-300 ease-out"
            style={{
              left: `${activeIdx * 25}%`,
              width: "25%",
              background: `linear-gradient(90deg, ${tier.color}, ${V})`,
              boxShadow: `0 0 8px ${tier.color}`,
            }}
          />
        </div>

        {/* Scrollable tab content (animated on switch) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5">
          <div key={activeTab} style={{ animation: "smFadeUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) both" }}>
            {activeTab === "overview" && <OverviewTab xp={xpValue} tier={tier} nextTier={nextTier} progress={progress} />}
            {activeTab === "ranks" && <RanksTab xp={xpValue} />}
            {activeTab === "earn" && <EarnTab />}
            {activeTab === "perks" && <PerksTab xp={xpValue} />}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-shrink-0 items-center justify-between gap-3 border-t px-5 py-3.5" style={{ borderColor: BORDER, background: SURF }}>
          <p className="text-[10px] leading-relaxed" style={{ color: MUTED }}>
            Earn XP from subscriptions, Fan Pass, shop &amp; daily activity
          </p>
          <button
            onClick={() => setActiveTab("earn")}
            className="sm-pill flex-shrink-0 rounded-full px-3.5 py-1.5 text-[10px] font-bold"
            style={{ background: "rgba(124,58,237,0.12)", color: "#a78bfa", border: "none", cursor: "pointer" }}
          >
            How to earn →
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}