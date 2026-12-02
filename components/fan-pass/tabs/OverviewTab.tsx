"use client";
import { useEffect, useState } from "react";
import { showAppToast } from "@/components/ui/app-toast";
import type { PassLevel, InitialPassData, DashboardUser, Quest } from "@/lib/types";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const BORDER = "rgba(124,58,237,0.12)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

function levelBadgeColor(level: number): string {
  if (level >= 50) return "#fbbf24";
  if (level >= 35) return "#a78bfa";
  if (level >= 20) return "#38bdf8";
  if (level >= 10) return "#4ade80";
  if (level >= 5)  return "#7c3aed";
  return "#94a3b8";
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const OV_STYLES = `
  @keyframes ovFadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes ovShimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes ovFloat {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50%      { transform: translateY(-6px) rotate(4deg); }
  }

  .ov-stat {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .ov-stat:hover {
    transform: translateY(-3px);
    border-color: rgba(124,58,237,0.28) !important;
    box-shadow: 0 14px 36px rgba(0,0,0,0.3);
  }

  .ov-xp-fill {
    background-size: 200% 100%;
    animation: ovShimmer 3s linear infinite;
  }

  .ov-action {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .ov-action:hover {
    transform: translateY(-2px);
    border-color: rgba(239,57,118,0.35) !important;
    background: rgba(239,57,118,0.06) !important;
    box-shadow: 0 10px 26px rgba(0,0,0,0.25);
  }
  .ov-action:active { transform: translateY(0) scale(0.97); }
  .ov-action .ov-arrow { transition: transform 0.25s ease; }
  .ov-action:hover .ov-arrow { transform: translateX(3px); }

  .ov-cta {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .ov-cta:hover {
    transform: translateY(-1px) scale(1.02);
    box-shadow: 0 10px 26px rgba(0,0,0,0.3);
  }
  .ov-cta:active { transform: scale(0.97); }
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

// ─── Stat card with animated counter ──────────────────────────────────────────
function StatCard({ label, value, suffix = "", icon, color, index }: {
  label: string; value: number; suffix?: string; icon: string; color: string; index: number;
}) {
  const n = useCountUp(value);
  return (
    <div
      className="ov-stat flex flex-col gap-2.5 rounded-2xl border p-4"
      style={{
        background: "rgba(255,255,255,0.02)",
        borderColor: BORDER,
        animation: `ovFadeUp 0.5s ease ${0.08 * index}s both`,
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="flex size-7 items-center justify-center rounded-lg border text-[13px]"
          style={{ background: `${color}0c`, borderColor: `${color}1e` }}
        >
          {icon}
        </span>
        <span className="text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
          {label}
        </span>
      </div>
      <span className="text-[22px] font-extrabold leading-none tabular-nums tracking-tight" style={{ color: TEXT }}>
        {n.toLocaleString()}{suffix}
      </span>
    </div>
  );
}

interface OverviewTabProps {
  user:        DashboardUser;
  passLevel:   PassLevel;
  passData:    InitialPassData;
  quests:      Quest[];
  questsLoading: boolean;
  questsError: string | null;
  onTabChange: (tab: string) => void;
  seasonId:    number;
  onRefresh:   () => void;
}

export default function OverviewTab({
  user,
  passLevel,
  passData,
  quests,
  questsLoading,
  questsError,
  onTabChange,
  seasonId,
  onRefresh,
}: OverviewTabProps) {
  const badgeColor = levelBadgeColor(passLevel.level);
  const [isPurchasing, setIsPurchasing] = useState(false);

  async function handlePurchaseVip() {
    setIsPurchasing(true);
    try {
      const res = await fetch("/api/fan-pass/vip/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seasonId }),
      });
      const data = await res.json();
      if (!res.ok) {
        showAppToast(data.error || "Failed to purchase VIP Pass", "error");
        return;
      }
      showAppToast("VIP Pass purchased successfully!");
      // Refresh the user data to show VIP status
      onRefresh();
    } catch (err) {
      showAppToast("An error occurred while purchasing VIP Pass", "error");
    } finally {
      setIsPurchasing(false);
    }
  }
  const quickActions = quests
    .filter((quest) => quest.status !== "completed")
    .sort((a, b) => {
      const rank = (quest: Quest) => (quest.progress > 0 ? 0 : 1);
      return rank(a) - rank(b);
    })
    .slice(0, 4);

  return (
    <div className="flex flex-col gap-6">
      <style>{OV_STYLES}</style>

      {/* ── Hero card ── */}
      <div
        className="relative overflow-hidden rounded-3xl border p-6"
        style={{
          background: "linear-gradient(135deg, rgba(239,57,118,0.10) 0%, rgba(18,18,34,0.92) 60%)",
          borderColor: "rgba(239,57,118,0.22)",
          animation: "ovFadeUp 0.5s ease both",
        }}
      >
        <div
          className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(239,57,118,0.14) 0%, transparent 70%)" }}
        />

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center">
          {/* Avatar + level bubble */}
          <div className="relative shrink-0">
            <div
              className="flex size-16 items-center justify-center overflow-hidden rounded-full border-2 text-2xl"
              style={{ borderColor: badgeColor, background: "rgba(239,57,118,0.15)", boxShadow: `0 0 18px ${badgeColor}40` }}
            >
              {user.image ? (
                <img src={user.image} alt={user.name} className="size-full object-cover" />
              ) : (
                <span className="font-extrabold text-white">{user.name[0]?.toUpperCase()}</span>
              )}
            </div>
            <div
              className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full text-[9px] font-extrabold"
              style={{ background: badgeColor, color: "#0d0d1a", border: "2px solid #121222" }}
            >
              {passLevel.level}
            </div>
          </div>

          {/* Info + XP bar */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-[18px] font-extrabold tracking-tight" style={{ color: TEXT }}>
                {user.name}
              </h2>
              {user.isVip && (
                <span
                  className="rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em]"
                  style={{ background: "rgba(239,57,118,0.15)", borderColor: "rgba(239,57,118,0.4)", color: P }}
                >
                  VIP Pass
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[12px] font-bold" style={{ color: badgeColor }}>
              {passLevel.title} · Level {passLevel.level}
            </p>

            {/* XP bar — clickable to quests */}
            <button onClick={() => onTabChange("quests")} className="group mt-3.5 w-full text-left" title="View quests to earn XP" style={{ cursor: "pointer", background: "none", border: "none" }}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-bold tabular-nums uppercase tracking-[0.14em]" style={{ color: MUTED }}>
                  {passLevel.currentXp.toLocaleString()} / {passLevel.xpForNextLevel.toLocaleString()} XP
                </span>
                <span
                  className="flex items-center gap-1 text-[10px] font-bold opacity-70 transition-opacity group-hover:opacity-100"
                  style={{ color: badgeColor }}
                >
                  {passLevel.progressPercent}%
                  <svg className="ov-arrow" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                </span>
              </div>
              <div className="relative h-2.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
                <div
                  className="ov-xp-fill h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${passLevel.progressPercent}%`,
                    backgroundImage: `linear-gradient(90deg, ${P}, ${badgeColor}, ${P})`,
                    boxShadow: `0 0 8px ${badgeColor}60`,
                  }}
                />
                <div className="absolute inset-0 rounded-full bg-white/0 transition-all group-hover:bg-white/10" />
              </div>
              <p className="mt-1.5 text-[10px] transition-colors" style={{ color: "rgba(232,228,240,0.3)" }}>
                {(passLevel.xpForNextLevel - passLevel.currentXp).toLocaleString()} XP to Level {passLevel.level + 1}
                <span
                  className="ml-1.5 font-bold opacity-0 transition-opacity group-hover:opacity-100"
                  style={{ color: P }}
                >
                  → Do quests
                </span>
              </p>
            </button>
          </div>
        </div>
      </div>

      {/* ── Stats grid ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total XP"    value={passData.totalXpEarned}    icon="⚡" color="#ef3976" index={0} />
        <StatCard label="Coins"       value={passData.totalCoinsEarned} icon="💰" color="#fbbf24" index={1} />
        <StatCard label="Day Streak"  value={passData.currentStreak} suffix="d" icon="🔥" color="#fb923c" index={2} />
        <StatCard label="Best Streak" value={passData.longestStreak} suffix="d" icon="🏆" color="#c084fc" index={3} />
      </div>

      {/* ── Streak freeze ── */}
      {passData.streakFreezes > 0 && (
        <div
          className="ov-stat flex items-center gap-3.5 rounded-2xl border px-4.5 py-3.5"
          style={{ background: "rgba(59,130,246,0.06)", borderColor: "rgba(59,130,246,0.22)", animation: "ovFadeUp 0.5s ease 0.15s both" }}
        >
          <span
            className="flex size-10 flex-shrink-0 items-center justify-center rounded-xl border text-[18px]"
            style={{ background: "rgba(59,130,246,0.08)", borderColor: "rgba(59,130,246,0.2)" }}
          >
            🛡️
          </span>
          <div>
            <p className="text-[12px] font-bold" style={{ color: "#93c5fd" }}>
              {passData.streakFreezes} Streak Freeze{passData.streakFreezes > 1 ? "s" : ""} Active
            </p>
            <p className="mt-0.5 text-[10px]" style={{ color: MUTED }}>
              Your streak is protected if you miss a day
            </p>
          </div>
        </div>
      )}

      {/* ── Quick XP actions ── */}
      <div>
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
          Quick XP Actions
        </p>
        <div className="grid grid-cols-2 gap-3">
          {questsLoading ? (
            <p className="col-span-2 py-4 text-center text-[11px]" style={{ color: MUTED }}>
              Loading daily quests…
            </p>
          ) : questsError ? (
            <p className="col-span-2 py-4 text-center text-[11px]" style={{ color: MUTED }}>
              {questsError}
            </p>
          ) : quickActions.length > 0 ? quickActions.map((quest, i) => (
            <button
              key={quest.id}
              onClick={() => onTabChange("quests")}
              className="ov-action flex items-center gap-3 rounded-2xl border p-3.5 text-left"
              style={{
                background: "rgba(255,255,255,0.02)",
                borderColor: BORDER,
                cursor: "pointer",
                animation: `ovFadeUp 0.5s ease ${0.1 + i * 0.06}s both`,
              }}
            >
              <span
                className="flex size-9 flex-shrink-0 items-center justify-center rounded-xl border text-[16px]"
                style={{ background: "rgba(239,57,118,0.06)", borderColor: "rgba(239,57,118,0.16)" }}
              >
                {quest.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-bold" style={{ color: TEXT }}>{quest.title}</p>
                <p className="text-[10px] font-bold" style={{ color: P }}>
                  +{user.isVip && quest.isVipBonus ? quest.xpReward * 2 : quest.xpReward} XP
                  {quest.target > 1 && ` · ${quest.current}/${quest.target}`}
                </p>
              </div>
              <svg
                className="ov-arrow flex-shrink-0"
                width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke="rgba(232,228,240,0.25)" strokeWidth="2.5" strokeLinecap="round"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          )) : (
            <p className="col-span-2 py-4 text-center text-[11px]" style={{ color: MUTED }}>
              No daily quests available right now.
            </p>
          )}
        </div>
      </div>

      {/* ── VIP upsell ── */}
      {!user.isVip && (
        <div
          className="relative overflow-hidden rounded-3xl border p-5"
          style={{
            background: "linear-gradient(135deg, #ef3976 0%, #c0305f 100%)",
            borderColor: "rgba(239,57,118,0.3)",
            animation: "ovFadeUp 0.5s ease 0.2s both",
          }}
        >
          <div className="pointer-events-none absolute -bottom-4 -right-4 select-none text-[80px] opacity-10" style={{ animation: "ovFloat 5s ease-in-out infinite" }}>
            💎
          </div>
          <div className="relative z-10">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/70">Unlock More</p>
            <h3 className="mb-2 text-[17px] font-extrabold leading-tight text-white">Go VIP · 2× XP on Everything</h3>
            <p className="mb-4 text-[12px] leading-relaxed text-white/80">
              Instant reward unlocks, exclusive badges, priority DMs and double XP on every action.
            </p>
            <button
              onClick={handlePurchaseVip}
              disabled={isPurchasing}
              className="ov-cta rounded-full bg-white px-5 py-2.5 text-[12px] font-bold"
              style={{ color: P, border: "none", cursor: isPurchasing ? "not-allowed" : "pointer", opacity: isPurchasing ? 0.7 : 1 }}
            >
              {isPurchasing ? "Purchasing..." : "Upgrade to VIP Pass"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}