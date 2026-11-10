"use client";
// components/fans-pass/tabs/RewardsTab.tsx
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import type { PassReward, DashboardUser, PassLevel } from "@/lib/types";
import { createPortal } from "react-dom";
import Image from "next/image";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const CARD = "#121222";
const SURF = "#0c0c18";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";
const MUTED_STRONG = "rgba(232,228,240,0.72)";
const GOLD = "#fbbf24";
const GREEN = "#4ade80";

function cn(...c: (string | boolean | undefined | null)[]) {
  return c.filter(Boolean).join(" ");
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const RW_STYLES = `
  @keyframes rwFadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes rwPop {
    0%   { transform: scale(0); }
    60%  { transform: scale(1.3); }
    100% { transform: scale(1); }
  }
  @keyframes rwPulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.45; }
  }
  @keyframes rwShimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes rwFloat {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50%      { transform: translateY(-6px) rotate(6deg); }
  }
  @keyframes rwClaimPop {
    from { transform: scale(0.5); opacity: 0; }
    to   { transform: scale(1); opacity: 1; }
  }
  @keyframes rwRing {
    0%, 100% { box-shadow: 0 0 0 5px rgba(251,191,36,0.18); }
    50%      { box-shadow: 0 0 0 9px rgba(251,191,36,0.07); }
  }

  .rw-card {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .rw-card-claimable:hover {
    transform: translateY(-3px);
  }
  .rw-card-claimable:active {
    transform: translateY(0) scale(0.96);
  }

  .rw-btn {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .rw-btn:hover {
    transform: translateY(-1px);
    filter: brightness(1.06);
  }
  .rw-btn:active {
    transform: translateY(0) scale(0.97);
  }

  .rw-claim-fill {
    background-size: 200% 100%;
    animation: rwShimmer 2.5s linear infinite;
  }
`;

interface FeaturedCreator {
  userId:    string;
  name:      string;
  username:  string;
  avatarUrl: string | null;
}

interface RewardsTabProps {
  rewards:   PassReward[];
  passLevel: PassLevel;
  user:      DashboardUser;
  seasonId:  number;
  featuredCreator?: FeaturedCreator | null;
}

// Group rewards by level
function groupByLevel(rewards: PassReward[]): Map<number, { free?: PassReward; vip?: PassReward }> {
  const map = new Map<number, { free?: PassReward; vip?: PassReward }>();
  for (const r of rewards) {
    const existing = map.get(r.level) ?? {};
    if (r.tier === "free") existing.free = r;
    else existing.vip = r;
    map.set(r.level, existing);
  }
  return map;
}

// ─── Claim animation overlay ──────────────────────────────────────────────────
function ClaimAnim({ reward, featuredMedia, addedToInventory, onDone }: {
  reward: PassReward;
  featuredMedia: { mediaUrl: string | null; mediaType: string | null; thumbnailUrl: string | null } | null;
  addedToInventory: boolean;
  onDone: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);

  const isExclusive = reward.rewardType === "exclusive_content" && featuredMedia;

  return createPortal(
    <div
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)" }}
    >
      {/* Floating sparkles */}
      <span className="absolute text-[22px]" style={{ top: "18%", left: "22%", animation: "rwFloat 1.6s ease-in-out infinite" }}>✨</span>
      <span className="absolute text-[18px]" style={{ top: "26%", right: "20%", animation: "rwFloat 2s ease-in-out infinite 0.3s" }}>✨</span>
      <span className="absolute text-[16px]" style={{ bottom: "24%", left: "28%", animation: "rwFloat 1.8s ease-in-out infinite 0.6s" }}>⭐</span>

      <div
        className="flex flex-col items-center gap-4 text-center"
        style={{ animation: "rwClaimPop 0.5s cubic-bezier(0.175,0.885,0.32,1.6) forwards" }}
      >
        {isExclusive ? (
          <>
            <div
              className="max-w-70 overflow-hidden rounded-2xl border-2"
              style={{ borderColor: GOLD, boxShadow: "0 0 40px rgba(251,191,36,0.5)" }}
            >
              {featuredMedia.mediaType === "video" ? (
                <video
                  src={featuredMedia.mediaUrl ?? undefined}
                  poster={featuredMedia.thumbnailUrl ?? undefined}
                  className="w-full"
                  autoPlay muted loop
                  style={{ maxHeight: 320, objectFit: "cover" }}
                />
              ) : (
                <Image
                  src={featuredMedia.mediaUrl ?? featuredMedia.thumbnailUrl ?? ""}
                  alt=""
                  className="w-full"
                  style={{ maxHeight: 320, objectFit: "cover" }}
                />
              )}
            </div>
            <p className="text-[14px] font-extrabold text-white">🌟 Exclusive Content Unlocked!</p>
          </>
        ) : (
          <div className="text-[72px]" style={{ filter: `drop-shadow(0 0 24px ${GOLD})` }}>
            {reward.icon}
          </div>
        )}

        <div
          className="relative overflow-hidden rounded-2xl border px-8 py-5"
          style={{
            background: CARD,
            borderColor: "rgba(251,191,36,0.4)",
            boxShadow: "0 0 40px rgba(251,191,36,0.25)",
          }}
        >
          <div
            className="rw-claim-fill absolute inset-x-0 top-0 h-0.75"
            style={{ backgroundImage: `linear-gradient(90deg, ${GOLD}, #fff, ${GOLD})` }}
          />
          <p className="mb-1 text-[11px] font-extrabold uppercase tracking-[0.18em]" style={{ color: GOLD }}>
            Level {reward.level} Reward
          </p>
          <p className="text-[20px] font-extrabold tracking-tight" style={{ color: TEXT }}>
            {reward.label}
          </p>
          <p className="mt-1.5 text-[11px] font-bold" style={{ color: GREEN }}>
            {addedToInventory ? "✓ Added to your inventory" : "✓ Reward claimed"}
          </p>
        </div>
          </div>
    </div>,
    document.body   // ← the missing 2nd argument (container)
  );
}

// ─── Reward card ──────────────────────────────────────────────────────────────
function RewardCard({ reward, isVip, side, onClaim, isClaiming }: {
  reward?: PassReward;
  isVip: boolean;
  side: "free" | "vip";
  onClaim: (r: PassReward) => void;
  isClaiming: boolean;
}) {
  if (!reward) {
    return <div className="h-24" />;
  }

  const isLocked    = !reward.isAvailable || (reward.isVipOnly && !isVip);
  const isClaimed   = reward.claimed;
  const isReady     = reward.isAvailable && !isClaimed && (!reward.isVipOnly || isVip);
  const isExclusive = reward.rewardType === "exclusive_content";

  return (
    <button
      onClick={() => isReady && onClaim(reward)}
      disabled={!isReady || isClaiming}
      className={cn(
        "rw-card relative flex h-24 flex-col items-center justify-center gap-2 rounded-2xl border p-3.5",
        isReady && "rw-card-claimable",
        isLocked && "opacity-40 grayscale"
      )}
      style={{
        background: isClaimed
          ? "rgba(74,222,128,0.06)"
          : isReady
            ? side === "vip" ? "rgba(251,191,36,0.08)" : "rgba(124,58,237,0.07)"
            : "rgba(255,255,255,0.02)",
        borderColor: isClaimed
          ? "rgba(74,222,128,0.3)"
          : isReady
            ? side === "vip" ? "rgba(251,191,36,0.45)" : "rgba(124,58,237,0.4)"
            : "rgba(255,255,255,0.05)",
        boxShadow: isReady
          ? side === "vip" ? "0 0 16px rgba(251,191,36,0.12)" : "0 0 16px rgba(124,58,237,0.12)"
          : "none",
        cursor: isReady ? "pointer" : isLocked ? "not-allowed" : "default",
      }}
    >
      {/* Status badges */}
      {isClaimed && (
        <span
          className="absolute -right-2 -top-2 z-10 flex size-5 items-center justify-center rounded-full text-[9px] font-extrabold text-white"
          style={{
            background: GREEN,
            boxShadow: "0 2px 8px rgba(74,222,128,0.4)",
            animation: "rwPop 0.4s cubic-bezier(0.175,0.885,0.32,1.275) both",
          }}
        >
          ✓
        </span>
      )}
      {isReady && (
        <span
          className="absolute -right-2 -top-2 z-10 rounded-full px-1.5 py-0.5 text-[7px] font-extrabold uppercase tracking-wider"
          style={{
            background: side === "vip" ? GOLD : V,
            color: side === "vip" ? "#1a1635" : "#fff",
            animation: "rwPulse 1.8s ease-in-out infinite",
          }}
        >
          {isClaiming ? "…" : "Claim"}
        </span>
      )}
      {reward.isVipOnly && isLocked && (
        <span className="absolute -right-2 -top-2 z-10 text-[13px]">🔒</span>
      )}
      {isExclusive && !isLocked && (
        <span className="absolute -left-1.5 -top-1.5 z-10 text-[11px]">🌟</span>
      )}

      {/* Icon chip */}
      <div
        className="flex size-10 items-center justify-center rounded-xl text-[20px]"
        style={{
          background: isClaimed
            ? "rgba(74,222,128,0.12)"
            : side === "vip" ? "rgba(251,191,36,0.15)" : "rgba(255,255,255,0.05)",
        }}
      >
        {reward.icon}
      </div>

      <p
        className="text-center text-[10px] font-bold leading-tight"
        style={{ color: isClaimed ? GREEN : side === "vip" ? GOLD : MUTED_STRONG }}
      >
        {reward.label}
      </p>
    </button>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
export default function RewardsTab({ rewards, passLevel, user, seasonId, featuredCreator }: RewardsTabProps) {
  const [localRewards, setLocalRewards] = useState(rewards);
  const [claimingId, setClaimingId] = useState<number | string | null>(null);
  const [claimAnimReward, setClaimAnimReward] = useState<PassReward | null>(null);
  const [claimAnimMedia, setClaimAnimMedia] = useState<any>(null);
  const [claimAddedToInventory, setClaimAddedToInventory] = useState(false);
  const [inventoryNotice, setInventoryNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { setLocalRewards(rewards); }, [rewards]);

  const grouped = groupByLevel(localRewards);
  const levels  = Array.from(grouped.keys()).sort((a, b) => a - b);

  const claimedCount = localRewards.filter((r) => r.claimed).length;
  const passedCount  = levels.filter((l) => l <= passLevel.level).length;
  const progressPct  = levels.length > 0 ? Math.round((passedCount / levels.length) * 100) : 0;

  const handleClaim = useCallback(async (reward: PassReward) => {
    setClaimingId(reward.id);
    setError(null);
    try {
      const res = await fetch("/api/fan-pass/rewards/claim", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ seasonId, rewardId: reward.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to claim");
        setClaimingId(null);
        return;
      }
      // Mark claimed locally for instant feedback
      setLocalRewards((prev) => prev.map((r) => (r.id === reward.id ? { ...r, claimed: true } : r)));
      // Trigger animation — pass featured media if it was an exclusive content reward
      setClaimAnimReward(reward);
      setClaimAnimMedia(data.featuredMedia ?? null);
      setClaimAddedToInventory(data.addedToInventory === true);
      setInventoryNotice(data.addedToInventory === true ? reward.label : null);
    } catch {
      setError("Something went wrong");
    } finally {
      setClaimingId(null);
    }
  }, [seasonId]);

  return (
    <div className="flex flex-col gap-6" style={{ fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif" }}>
      <style>{RW_STYLES}</style>

      {/* ── Header row ── */}
      <div className="flex items-center justify-between" style={{ animation: "rwFadeUp 0.4s ease both" }}>
        <div className="flex items-center gap-2.5">
          <span
            className="flex size-8 items-center justify-center rounded-xl border text-[14px]"
            style={{ background: "rgba(124,58,237,0.08)", borderColor: "rgba(124,58,237,0.2)" }}
          >
            🎁
          </span>
          <p className="text-[14px] font-extrabold tracking-tight" style={{ color: TEXT }}>
            Reward Track
          </p>
        </div>
        <span
          className="rounded-full border px-3 py-1.5 text-[10px] font-bold tabular-nums"
          style={{ background: "rgba(124,58,237,0.08)", borderColor: "rgba(124,58,237,0.22)", color: "#a78bfa" }}
        >
          {claimedCount}/{localRewards.length} claimed
        </span>
      </div>

      {/* ── Featured creator banner ── */}
      {featuredCreator && (
        <div
          className="rw-card flex items-center gap-3.5 rounded-2xl border px-4 py-3.5"
          style={{
            background: "linear-gradient(135deg, rgba(251,191,36,0.08), rgba(124,58,237,0.06))",
            borderColor: "rgba(251,191,36,0.25)",
            animation: "rwFadeUp 0.5s ease 0.05s both",
          }}
        >
          <div
            className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 text-[15px] font-extrabold text-white"
            style={{
              background: featuredCreator.avatarUrl ? "transparent" : GRAD,
              borderColor: GOLD,
              boxShadow: "0 0 14px rgba(251,191,36,0.3)",
            }}
          >
            {featuredCreator.avatarUrl ? (
              <Image src={featuredCreator.avatarUrl} width={44} height={44} className="size-full object-cover" alt="" />
            ) : (
              featuredCreator.name.charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: GOLD }}>
              🌟 This Season&apos;s Rewards Feature
            </p>
            <p className="truncate text-[13px] font-extrabold" style={{ color: TEXT }}>
              {featuredCreator.name}
            </p>
          </div>
          <span
            className="shrink-0 rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em]"
            style={{ background: "rgba(251,191,36,0.1)", borderColor: "rgba(251,191,36,0.3)", color: GOLD }}
          >
            Featured
          </span>
        </div>
      )}

      {/* ── Error toast ── */}
      {error && (
        <div
          className="flex items-center gap-3 rounded-2xl border px-4 py-3"
          style={{ background: "rgba(239,57,118,0.07)", borderColor: "rgba(239,57,118,0.3)", animation: "rwFadeUp 0.3s ease both" }}
        >
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-xl border text-[14px]"
            style={{ background: "rgba(239,57,118,0.08)", borderColor: "rgba(239,57,118,0.2)" }}
          >
            ⚠️
          </span>
          <p className="flex-1 text-[12px] font-bold" style={{ color: P }}>{error}</p>
          <button
            onClick={() => setError(null)}
            className="rw-btn flex size-7 items-center justify-center rounded-lg text-[11px]"
            style={{ background: "rgba(255,255,255,0.04)", color: MUTED, border: "none", cursor: "pointer" }}
          >
            ✕
          </button>
        </div>
      )}

      {inventoryNotice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3"
          style={{ background: "rgba(74,222,128,0.07)", borderColor: "rgba(74,222,128,0.25)", animation: "rwFadeUp 0.3s ease both" }}
        >
          <p className="text-[12px] font-bold" style={{ color: TEXT }}>
            {inventoryNotice} is in your Shop inventory.
          </p>
          <Link
            href="/dashboard/user/shop?tab=inventory"
            className="rounded-full px-4 py-2 text-[11px] font-extrabold"
            style={{ background: GRAD, color: "#fff", textDecoration: "none" }}
          >
            Go to Inventory →
          </Link>
          <button
            type="button"
            aria-label="Dismiss inventory notice"
            onClick={() => setInventoryNotice(null)}
            className="rounded-lg px-2 py-1 text-[12px]"
            style={{ background: "rgba(255,255,255,0.04)", color: MUTED, border: "none", cursor: "pointer" }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Track header ── */}
      <div className="grid grid-cols-[1fr_56px_1fr] gap-3 px-1" style={{ animation: "rwFadeUp 0.4s ease 0.1s both" }}>
        <span className="text-center text-[9px] font-bold uppercase tracking-[0.18em]" style={{ color: MUTED }}>
          Free Track
        </span>
        <div />
        <span className="text-center text-[9px] font-bold uppercase tracking-[0.18em]" style={{ color: GOLD }}>
          💎 VIP Track
        </span>
      </div>

      {/* ── Reward rows ── */}
      <div className="relative flex flex-col gap-5">
        {/* Base spine */}
        <div
          className="absolute bottom-4 left-1/2 top-4 w-px -translate-x-1/2"
          style={{ background: "rgba(251,191,36,0.10)" }}
        />
        {/* Progress spine */}
        <div
          className="absolute left-1/2 top-4 w-px -translate-x-1/2 transition-all duration-700"
          style={{
            height: `${Math.max(0, progressPct - 8)}%`,
            background: `linear-gradient(to bottom, ${V}, ${P})`,
            boxShadow: "0 0 8px rgba(124,58,237,0.4)",
          }}
        />

        {levels.map((lvl, i) => {
          const pair = grouped.get(lvl)!;
          const isCurrentLevel = lvl === passLevel.level;
          const isPassed = lvl < passLevel.level;
          return (
            <div
              key={lvl}
              className="grid grid-cols-[1fr_56px_1fr] items-center gap-3"
              style={{ animation: `rwFadeUp 0.5s ease ${Math.min(i, 8) * 0.05}s both` }}
            >
              <RewardCard
                reward={pair.free}
                isVip={user.isVip}
                side="free"
                onClaim={handleClaim}
                isClaiming={claimingId === pair.free?.id}
              />

              {/* Level node */}
              <div className="relative z-10 flex items-center justify-center">
                <div
                  className="flex size-12 items-center justify-center rounded-full border-2 text-[12px] font-extrabold transition-all duration-300"
                  style={
                    isCurrentLevel
                      ? {
                          background: GOLD,
                          borderColor: SURF,
                          color: "#1a1635",
                          transform: "scale(1.08)",
                          animation: "rwRing 2.2s ease-in-out infinite",
                        }
                      : isPassed
                        ? { background: "rgba(251,191,36,0.55)", borderColor: SURF, color: "#fff" }
                        : { background: SURF, borderColor: "rgba(255,255,255,0.08)", color: "rgba(232,228,240,0.25)" }
                  }
                >
                  {lvl}
                </div>
              </div>

              <RewardCard
                reward={pair.vip}
                isVip={user.isVip}
                side="vip"
                onClaim={handleClaim}
                isClaiming={claimingId === pair.vip?.id}
              />
            </div>
          );
        })}
      </div>

      {/* ── VIP upsell ── */}
      {!user.isVip && (
        <div
          className="relative overflow-hidden rounded-3xl border"
          style={{ borderColor: "rgba(251,191,36,0.3)", animation: "rwFadeUp 0.5s ease 0.15s both" }}
        >
          <div
            className="relative flex items-center gap-4 p-5"
            style={{ background: "linear-gradient(135deg, rgba(251,191,36,0.10), rgba(124,58,237,0.08))" }}
          >
            <div
              className="pointer-events-none absolute -bottom-4 -right-3 select-none text-[72px] opacity-10"
              style={{ animation: "rwFloat 5s ease-in-out infinite" }}
            >
              💎
            </div>
            <span
              className="relative z-10 flex size-11 shrink-0 items-center justify-center rounded-2xl border text-[22px]"
              style={{ background: "rgba(251,191,36,0.1)", borderColor: "rgba(251,191,36,0.25)" }}
            >
              💎
            </span>
            <div className="relative z-10 min-w-0 flex-1">
              <p className="text-[13px] font-extrabold" style={{ color: TEXT }}>
                {featuredCreator ? `Unlock ${featuredCreator.name}'s exclusive content` : "Unlock all VIP rewards"}
              </p>
              <p className="mt-0.5 text-[10px] leading-relaxed" style={{ color: MUTED }}>
                10 exclusive photo/video unlocks + 2× XP + every VIP reward on this track
              </p>
            </div>
            <button
              className="rw-btn relative z-10 shrink-0 rounded-full px-5 py-2 text-[11px] font-extrabold"
              style={{
                background: GOLD,
                color: "#1a1635",
                border: "none",
                cursor: "pointer",
                boxShadow: "0 6px 18px rgba(251,191,36,0.3)",
              }}
            >
              Go VIP
            </button>
          </div>
        </div>
      )}

      {/* ── Claim animation ── */}
      {claimAnimReward && (
        <ClaimAnim
          reward={claimAnimReward}
          featuredMedia={claimAnimMedia}
          addedToInventory={claimAddedToInventory}
          onDone={() => { setClaimAnimReward(null); setClaimAnimMedia(null); setClaimAddedToInventory(false); }}
        />
      )}
    </div>
  );
}