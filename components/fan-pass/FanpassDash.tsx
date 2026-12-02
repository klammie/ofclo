"use client";
import { useState } from "react";
import { showAppToast } from "@/components/ui/app-toast";
import { getLevelFromXp } from "@/lib/xp";
import type { FanPassVipPlan } from "@/lib/fanpass-vip-pricing";
import type { FansPassTab, DashboardUser, InitialPassData, PassLevel } from "@/lib/types";
import type {
  LiveSeason,
  LiveReward,
  LiveDayConfig,
  LiveMilestone,
  LiveLeaderboardEntry,
} from "@/lib/fan-pass-live.service";
import OverviewTab from "./tabs/OverviewTab";
import RewardsTab from "./tabs/RewardsTab";
import QuestsTab from "./tabs/QuestsTab";
import LeaderboardTab from "./tabs/LeaderboardTab";
import { LoginBonusPanel } from "./LoginBonusPanel";
import { FanPassVipPlanDialog } from "./FanPassVipPlanDialog";
import { useSeasonQuests } from "./useSeasonQuests";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const VIP_GRAD = "linear-gradient(135deg, #b7791f, #f6d365, #fff1b8)";
const VIP_ACCENT = "#f6d365";
const VIP_BORDER = "rgba(246,211,101,0.2)";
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

function VipCelebration({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fp-vip-celebration fixed inset-0 z-[110] flex items-center justify-center overflow-hidden bg-[#090613]/90 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vip-celebration-title"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {Array.from({ length: 16 }, (_, index) => (
          <span
            key={index}
            className="fp-vip-sparkle absolute size-1.5 rounded-full bg-amber-200"
            style={{
              left: `${8 + ((index * 37) % 84)}%`,
              top: `${10 + ((index * 53) % 78)}%`,
              animationDelay: `${(index % 7) * 0.18}s`,
              animationDuration: `${1.2 + (index % 4) * 0.35}s`,
            }}
          />
        ))}
      </div>
      <div className="fp-vip-card relative w-full max-w-sm overflow-hidden rounded-[28px] border border-amber-200/30 bg-[#17150e] px-7 py-9 text-center shadow-[0_0_90px_rgba(246,211,101,0.18)]">
        <div className="absolute inset-x-0 top-0 h-1" style={{ background: VIP_GRAD }} />
        <div className="relative mx-auto mb-6 flex size-28 items-center justify-center">
          <div className="fp-vip-orbit absolute inset-0 rounded-full border border-dashed border-amber-200/50" />
          <div className="absolute inset-3 rounded-full bg-amber-400/15 blur-xl" />
          <span className="fp-vip-gem relative text-6xl drop-shadow-[0_0_22px_rgba(246,211,101,0.55)]" aria-hidden="true">💎</span>
        </div>
        <p className="mb-2 text-[10px] font-black uppercase tracking-[0.24em] text-amber-200">
          Pass upgraded
        </p>
        <h2 id="vip-celebration-title" className="text-3xl font-black text-white">
          VIP unlocked!
        </h2>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-white/60">
          You&apos;ve successfully upgraded to VIP. Enjoy your rewards!
        </p>
        <button
          type="button"
          onClick={onClose}
          autoFocus
          className="mt-7 w-full rounded-xl px-5 py-3 text-sm font-black text-white transition hover:brightness-110"
          style={{ background: VIP_GRAD, boxShadow: "0 8px 26px rgba(246,211,101,0.2)" }}
        >
          Let&apos;s go
        </button>
      </div>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const FP_STYLES = `
  @keyframes fpFadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fpTabIn {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fpShimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes fpPulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.4; }
  }
  @keyframes fpVipBackdrop {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes fpVipCard {
    0%   { opacity: 0; transform: translateY(18px) scale(0.9); }
    70%  { opacity: 1; transform: translateY(-3px) scale(1.02); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes fpVipGem {
    0%, 100% { transform: translateY(0) rotate(-8deg) scale(1); }
    50%      { transform: translateY(-8px) rotate(8deg) scale(1.08); }
  }
  @keyframes fpVipOrbit {
    to { transform: rotate(360deg); }
  }
  @keyframes fpVipSparkle {
    0%, 100% { opacity: 0.25; transform: scale(0.6); }
    50%      { opacity: 1; transform: scale(1.2); }
  }

  .fp-vip-celebration { animation: fpVipBackdrop 0.25s ease-out both; }
  .fp-vip-card { animation: fpVipCard 0.55s cubic-bezier(0.16, 1, 0.3, 1) both; }
  .fp-vip-gem { animation: fpVipGem 1.8s ease-in-out infinite; }
  .fp-vip-orbit { animation: fpVipOrbit 12s linear infinite; }
  .fp-vip-sparkle { animation: fpVipSparkle 1.6s ease-in-out infinite; }

  .fp-tab {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .fp-tab:hover {
    color: rgba(232,228,240,0.85);
    background: rgba(124,58,237,0.06);
  }
  .fp-vip-theme .fp-tab:hover {
    color: #fff1b8;
    background: rgba(246,211,101,0.08);
  }
  .fp-tab:active { transform: scale(0.97); }

  .fp-pill-tab {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .fp-pill-tab:active { transform: scale(0.95); }

  .fp-vip-btn {
    position: relative;
    overflow: hidden;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .fp-vip-btn::after {
    content: '';
    position: absolute;
    top: 0; left: -100%;
    width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent);
  }
  .fp-vip-btn:hover::after { animation: fpShimmer 0.8s ease forwards; }
  .fp-vip-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 10px 28px rgba(124,58,237,0.4);
  }
  .fp-vip-btn:active { transform: translateY(0) scale(0.97); }

  .fp-bar-fill {
    background-size: 200% 100%;
    animation: fpShimmer 3s linear infinite;
  }

  .fp-vip-theme .ov-stat,
  .fp-vip-theme .rw-card {
    background: rgba(246,211,101,0.035) !important;
    border-color: rgba(246,211,101,0.18) !important;
  }
  .fp-vip-theme .ov-stat:hover,
  .fp-vip-theme .rw-card:hover {
    border-color: rgba(246,211,101,0.42) !important;
  }

  @media (prefers-reduced-motion: reduce) {
    .fp-bar-fill, .fp-vip-celebration, .fp-vip-card, .fp-vip-gem,
    .fp-vip-orbit, .fp-vip-sparkle { animation: none !important; }
  }
`;

const TABS: { id: FansPassTab; label: string; icon: string }[] = [
  { id: "overview",    label: "Overview",    icon: "🏠" },
  { id: "rewards",     label: "Rewards",     icon: "🎁" },
  { id: "quests",      label: "Quests",      icon: "🎯" },
  { id: "login-bonus", label: "Daily Bonus", icon: "🔥" },
  { id: "leaderboard", label: "Leaderboard", icon: "🏆" },
];

// ─── Props ────────────────────────────────────────────────────────────────────
interface FansPassDashboardProps {
  season:             LiveSeason;
  initialPassData:    InitialPassData & { currentDaySlot?: number };
  initialRewards:     LiveReward[];
  initialDayConfig:   LiveDayConfig[];
  initialMilestones:  LiveMilestone[];
  initialLeaderboard: LiveLeaderboardEntry[];
  user:               DashboardUser;
  defaultTab?:        string;
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function FansPassDashboard({
  season,
  initialPassData,
  initialRewards,
  initialDayConfig,
  initialLeaderboard,
  user,
  defaultTab,
}: FansPassDashboardProps) {
  const [activeTab, setActiveTab] = useState(defaultTab ?? "overview");
  const [passData, setPassData]   = useState(initialPassData);
  const [rewards, setRewards]     = useState(initialRewards);
  const [isVip, setIsVip] = useState(user.isVip);
  const { quests, loading: questsLoading, error: questsError } = useSeasonQuests(season.id);
  const [isPurchasingVip, setIsPurchasingVip] = useState(false);
  const [vipPlan, setVipPlan] = useState<FanPassVipPlan>("monthly");
  const [isVipPlanDialogOpen, setIsVipPlanDialogOpen] = useState(false);
  const [showVipCelebration, setShowVipCelebration] = useState(false);

  const passLevel: PassLevel = getLevelFromXp(passData.totalXpEarned);
  const badgeColor = levelBadgeColor(passLevel.level);
  const urgent = season.daysLeft <= 3;
  const vipUser = isVip === user.isVip ? user : { ...user, isVip };

  async function refreshPassData() {
    try {
      const res = await fetch(`/api/fan-pass/season?refresh=1`);
      if (!res.ok) return;
      const data = await res.json();
      setPassData((prev) => ({
        ...prev,
        currentStreak:    data.currentStreak,
        totalXpEarned:    data.totalXpEarned,
        totalCoinsEarned: data.totalCoinsEarned,
        longestStreak:    data.longestStreak,
        streakFreezes:    data.streakFreezes,
        currentDaySlot:   data.currentDaySlot,
      }));
      if (data.rewards) setRewards(data.rewards);
    } catch {}
  }

  async function handlePurchaseVip() {
    setIsPurchasingVip(true);
    try {
      const res = await fetch("/api/fan-pass/vip/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seasonId: season.id, plan: vipPlan }),
      });
      const data = await res.json();
      if (!res.ok) {
        showAppToast(data.error || "Failed to purchase VIP Pass", "error");
        return;
      }
      setIsVip(true);
      setIsVipPlanDialogOpen(false);
      setShowVipCelebration(true);
    } catch {
      showAppToast("An error occurred while purchasing VIP Pass", "error");
    } finally {
      setIsPurchasingVip(false);
    }
  }

  return (
    <div
      className={`w-full${isVip ? " fp-vip-theme" : ""}`}
      style={{
        fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif",
        background: isVip
          ? "radial-gradient(ellipse at 50% 0%, rgba(183,121,31,0.1), transparent 48%), #0b0a08"
          : undefined,
      }}
    >
      <style>{FP_STYLES}</style>
      <FanPassVipPlanDialog
        open={isVipPlanDialogOpen}
        selectedPlan={vipPlan}
        isPurchasing={isPurchasingVip}
        onSelectPlan={setVipPlan}
        onPurchase={handlePurchaseVip}
        onClose={() => setIsVipPlanDialogOpen(false)}
      />
      {showVipCelebration && <VipCelebration onClose={() => setShowVipCelebration(false)} />}

      {/* ── Page header ── */}
      <div
        className="relative overflow-hidden border-b px-4 pt-6 pb-6 sm:px-8 sm:pt-9"
        style={{
          borderColor: isVip ? VIP_BORDER : BORDER,
          background: isVip
            ? "linear-gradient(115deg, rgba(246,211,101,0.055), transparent 48%, rgba(183,121,31,0.045))"
            : undefined,
          animation: "fpFadeUp 0.5s ease both",
        }}
      >
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-55 w-155 -translate-x-1/2"
          style={{
            background: isVip
              ? "radial-gradient(ellipse, rgba(246,211,101,0.16) 0%, transparent 70%)"
              : "radial-gradient(ellipse, rgba(124,58,237,0.12) 0%, transparent 70%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-4xl">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            {/* Title block */}
            <div>
              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                {isVip && (
                  <span
                    className="rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.16em]"
                    style={{ background: "rgba(246,211,101,0.12)", borderColor: "rgba(246,211,101,0.38)", color: "#ffe9a6" }}
                  >
                    💎 VIP Edition
                  </span>
                )}
                <span
                  className="rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em]"
                  style={{
                    background: isVip ? "rgba(246,211,101,0.12)" : "rgba(124,58,237,0.08)",
                    borderColor: isVip ? "rgba(246,211,101,0.4)" : "rgba(124,58,237,0.22)",
                    color: isVip ? "#ffe9a6" : "#a78bfa",
                  }}
                >
                  {season.name}
                </span>
                <span
                  className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em]"
                  style={{
                    background: urgent ? "rgba(239,57,118,0.08)" : "rgba(255,255,255,0.03)",
                    borderColor: urgent ? "rgba(239,57,118,0.3)" : BORDER,
                    color: urgent ? P : MUTED,
                  }}
                >
                  <span
                    className="size-1.5 rounded-full"
                    style={{
                      background: urgent ? P : "#4ade80",
                      animation: urgent ? "fpPulse 1.6s ease-in-out infinite" : "none",
                    }}
                  />
                  {season.daysLeft === 0 ? "Ends today" : `${season.daysLeft} days left`}
                </span>
              </div>
              <h1 className="text-[26px] font-extrabold leading-none tracking-[-0.02em] sm:text-[34px]" style={{ color: TEXT }}>
                Fans{" "}
                <span style={{ background: isVip ? VIP_GRAD : GRAD, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                  Pass
                </span>
              </h1>
              <p className="mt-2 text-[12px]" style={{ color: MUTED }}>
                {season.description || "Earn XP, unlock rewards, climb the leaderboard"}
              </p>
            </div>

            {/* Level + VIP */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                className="flex items-center gap-3 rounded-2xl border px-4 py-2.5"
                style={{
                  background: isVip ? "rgba(246,211,101,0.055)" : "rgba(255,255,255,0.03)",
                  borderColor: isVip ? VIP_BORDER : BORDER,
                }}
              >
                <div
                  className="flex size-8 items-center justify-center rounded-full text-[11px] font-extrabold"
                  style={{ background: badgeColor, color: "#0d0d1a", boxShadow: `0 0 14px ${badgeColor}55` }}
                >
                  {passLevel.level}
                </div>
                <div>
                  <p className="text-[11px] font-bold" style={{ color: TEXT }}>{passLevel.title}</p>
                  <p className="text-[9px] tabular-nums" style={{ color: MUTED }}>
                    {passLevel.currentXp.toLocaleString()}/{passLevel.xpForNextLevel.toLocaleString()} XP
                  </p>
                </div>
              </div>

              {isVip ? (
                <div
                  className="flex items-center gap-1.5 rounded-full border px-3.5 py-2.5"
                  style={{
                    background: "rgba(246,211,101,0.12)",
                    borderColor: "rgba(246,211,101,0.48)",
                    boxShadow: "0 0 20px rgba(246,211,101,0.14)",
                  }}
                >
                  <span className="text-[12px]">💎</span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: "#ffe9a6" }}>
                    VIP Pass
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsVipPlanDialogOpen(true)}
                  disabled={isPurchasingVip}
                  className="fp-vip-btn rounded-full px-4.5 py-2.5 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-70"
                  style={{ background: GRAD, boxShadow: "0 6px 18px rgba(124,58,237,0.3)", border: "none" }}
                >
                  Get VIP
                </button>
              )}
            </div>
          </div>

          {/* Season progress */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[9px] font-bold uppercase tracking-[0.18em]" style={{ color: MUTED }}>
                Season Progress
              </span>
              <span className="text-[9px] font-bold tabular-nums" style={{ color: isVip ? VIP_ACCENT : "#a78bfa" }}>
                {season.progressPct}% through season
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
              <div
                className="fp-bar-fill h-full rounded-full transition-all duration-700"
                style={{
                  width: `${season.progressPct}%`,
                  backgroundImage: isVip ? VIP_GRAD : `linear-gradient(90deg, ${V}, ${P}, ${V})`,
                  boxShadow: isVip ? "0 0 14px rgba(246,211,101,0.4)" : "0 0 10px rgba(124,58,237,0.5)",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Tab bar — desktop underline tabs ── */}
      <div className="hidden border-b px-4 sm:block sm:px-8" style={{ borderColor: isVip ? VIP_BORDER : BORDER }}>
        <div className="mx-auto max-w-4xl">
          <div className="flex gap-1 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className="fp-tab relative flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3.5 text-[12px] font-bold"
                  style={isActive
                    ? { color: isVip ? "#ffe9a6" : "#a78bfa", borderColor: isVip ? VIP_ACCENT : V, background: isVip ? "rgba(246,211,101,0.12)" : "rgba(124,58,237,0.06)", cursor: "pointer" }
                    : { color: MUTED, borderColor: "transparent", cursor: "pointer" }}
                >
                  <span className="text-[14px]">{tab.icon}</span>
                  <span>{tab.label}</span>
                  {isActive && (
                    <span
                      className="absolute -bottom-px left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full"
                      style={{
                        background: isVip ? VIP_GRAD : GRAD,
                        boxShadow: isVip ? "0 0 14px rgba(246,211,101,0.55)" : "0 0 12px rgba(124,58,237,0.75)",
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Tab bar — mobile pill scroll ── */}
      <div className="border-b px-4 py-3 sm:hidden" style={{ borderColor: isVip ? VIP_BORDER : BORDER }}>
        <div className="flex gap-2 overflow-x-auto pb-0.5" style={{ scrollbarWidth: "none" }}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="fp-pill-tab flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-[12px] font-bold whitespace-nowrap"
                style={isActive
                  ? { background: isVip ? "rgba(246,211,101,0.14)" : "rgba(124,58,237,0.16)", borderColor: isVip ? "rgba(246,211,101,0.65)" : "rgba(124,58,237,0.45)", color: isVip ? "#fff1b8" : TEXT, boxShadow: isVip ? "0 0 18px rgba(246,211,101,0.18)" : "0 0 16px rgba(124,58,237,0.32)", cursor: "pointer" }
                  : { background: "rgba(255,255,255,0.03)", borderColor: BORDER, color: MUTED, cursor: "pointer" }}
              >
                <span className="text-[14px]">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Tab content (animated on switch) ── */}
      <div className="px-4 py-5 sm:px-8 sm:py-7">
        <div
          key={activeTab}
          className="mx-auto max-w-4xl"
          style={{ animation: "fpTabIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) backwards" }}
        >
          {activeTab === "overview" && (
            <OverviewTab
              user={vipUser}
              passLevel={passLevel}
              passData={passData}
              quests={quests}
              questsLoading={questsLoading}
              questsError={questsError}
              onTabChange={(tab) => setActiveTab(tab as FansPassTab)}
              seasonId={season.id}
              onRefresh={refreshPassData}
            />
          )}
          {activeTab === "rewards" && (
            <RewardsTab
              rewards={rewards}
              passLevel={passLevel}
              user={vipUser}
              seasonId={season.id}
              featuredCreator={season.featuredCreator}
            />
          )}
          {activeTab === "quests" && (
            <QuestsTab
              user={vipUser}
              quests={quests}
              loading={questsLoading}
              error={questsError}
            />
          )}
          {activeTab === "login-bonus" && (
            <div className="mx-auto max-w-lg">
              <LoginBonusPanel
                seasonId={season.id}
                isVip={isVip}
                onRefresh={refreshPassData}
              />
            </div>
          )}
          {activeTab === "leaderboard" && (
        <LeaderboardTab
          entries={initialLeaderboard}
          currentUserId={user.id}
          seasonId={season.id}
          currentUserAvatar={(user as any).image ?? (user as any).avatarUrl ?? (user as any).profile?.avatarUrl ?? null}
        />
      )}
        </div>
      </div>
    </div>
  );
}