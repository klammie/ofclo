"use client";
// components/fan-pass/tabs/LeaderboardTab.tsx
import { useEffect, useMemo, useState } from "react";
import type { LeaderboardEntry } from "@/lib/types";
import { getTierFromXp } from "@/components/status/StatusModal";
import StatusModal from "@/components/status/StatusModal";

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

// ─── Styles ───────────────────────────────────────────────────────────────────
const LB2_STYLES = `
  @keyframes lb2Rise {
    from { opacity: 0; transform: translateY(28px) scale(0.96); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes lb2FadeUp {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes lb2Crown {
    0%, 100% { transform: translate(-50%, 0) rotate(-6deg); }
    50%      { transform: translate(-50%, -6px) rotate(6deg); }
  }
  @keyframes lb2Pulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.4; }
  }
  @keyframes lb2Spot {
    0%, 100% { opacity: 0.45; transform: translateX(-50%) scale(1); }
    50%      { opacity: 0.85; transform: translateX(-50%) scale(1.08); }
  }
  @keyframes lb2Shine {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }

  .lb2-podium { transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
  .lb2-podium:hover { transform: translateY(-6px); }

  .lb2-row { transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1); }
  .lb2-row:hover { background: rgba(124,58,237,0.07) !important; transform: translateX(3px); }

  .lb2-shine {
    background-size: 200% 100%;
    animation: lb2Shine 2.6s linear infinite;
  }

  .lb2-tier-chip {
    transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s ease;
  }
  .lb2-tier-chip:hover { transform: scale(1.08); }
  .lb2-tier-chip:active { transform: scale(0.94); }
`;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

function useCountUp(target: number, duration = 1100): number {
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

// ─── Small pieces ─────────────────────────────────────────────────────────────
/** Tier chip — clickable for the current user (opens the Fan Status modal) */
function TierChip({ xp, onClick }: { xp: number; onClick?: () => void }) {
  const tier = getTierFromXp(xp);
  const clickable = Boolean(onClick);
  const Tag = (clickable ? "button" : "span") as any;
  return (
    <Tag
      {...(clickable ? { type: "button" as const, onClick, title: "View fan status" } : {})}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] ${clickable ? "lb2-tier-chip" : ""}`}
      style={{
        background: tier.bg,
        borderColor: tier.border,
        color: tier.color,
        cursor: clickable ? "pointer" : "default",
        boxShadow: clickable ? `0 0 8px ${tier.glow}` : "none",
        ...(clickable ? {} : {}),
      }}
    >
      <span className="text-[10px]">{tier.emoji}</span>
      {tier.label}
    </Tag>
  );
}

function StreakCell({ days }: { days: number }) {
  const color = days >= 7 ? "#fbbf24" : days >= 3 ? P : MUTED;
  return (
    <span className="flex items-center gap-1 text-[11px] font-bold tabular-nums" style={{ color }}>
      <span className="text-[12px]">🔥</span>
      {days}d
    </span>
  );
}

/** Avatar — falls back to currentUserAvatar for the session user when the entry has none */
function Avatar({ entry, size = 34, fallbackSrc = null }: {
  entry: LeaderboardEntry;
  size?: number;
  fallbackSrc?: string | null;
}) {
  const tier = getTierFromXp(entry.totalXp);
  const src  = entry.avatarUrl ?? (entry.isCurrentUser ? fallbackSrc : null);
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <div
        className="flex size-full items-center justify-center overflow-hidden rounded-full border-2 font-extrabold text-white"
        style={{
          borderColor: entry.isCurrentUser ? P : `${tier.color}80`,
          background: entry.isCurrentUser ? "rgba(239,57,118,0.2)" : "rgba(255,255,255,0.05)",
          fontSize: size * 0.34,
          boxShadow: entry.isCurrentUser ? `0 0 12px rgba(239,57,118,0.35)` : `0 0 8px ${tier.glow}`,
        }}
      >
        {src ? (
          <img src={src} alt={entry.displayName} className="size-full object-cover" />
        ) : (
          <span style={{ color: tier.color }}>{entry.displayName.slice(0, 2).toUpperCase()}</span>
        )}
      </div>
      <div
        className="absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full text-[7px] font-extrabold"
        style={{ background: tier.color, color: "#121222", border: "1.5px solid #121222" }}
      >
        {entry.level}
      </div>
    </div>
  );
}

// ─── Podium card (top 3) ──────────────────────────────────────────────────────
function PodiumCard({ entry, place, delay, fallbackSrc, onOpenStatus }: {
  entry: LeaderboardEntry;
  place: 1 | 2 | 3;
  delay: number;
  fallbackSrc?: string | null;
  onOpenStatus: () => void;
}) {
  const tier  = getTierFromXp(entry.totalXp);
  const xp    = useCountUp(entry.totalXp);
  const src   = entry.avatarUrl ?? (entry.isCurrentUser ? fallbackSrc : null);
  const pedH  = place === 1 ? 132 : place === 2 ? 96 : 76;
  const avSize = place === 1 ? 84 : 62;

  return (
    <div
      className="lb2-podium relative flex flex-1 flex-col items-center justify-end gap-3"
      style={{ animation: `lb2Rise 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s both` }}
    >
      {/* Spotlight behind #1 */}
      {place === 1 && (
        <div
          className="pointer-events-none absolute -top-14 left-1/2 size-44 rounded-full"
          style={{
            background: `radial-gradient(circle, ${tier.glow} 0%, transparent 70%)`,
            animation: "lb2Spot 3s ease-in-out infinite",
          }}
        />
      )}

      {/* Crown / medal */}
      <div className="relative flex flex-col items-center gap-2">
        {place === 1 ? (
          <span
            className="absolute -top-7 left-1/2 text-[26px]"
            style={{ animation: "lb2Crown 2.6s ease-in-out infinite", filter: "drop-shadow(0 0 10px rgba(251,191,36,0.7))" }}
          >
            👑
          </span>
        ) : (
          <span className="text-[18px]">{place === 2 ? "🥈" : "🥉"}</span>
        )}

        {/* Avatar */}
        <div
          className="flex items-center justify-center overflow-hidden rounded-full border-[3px] font-extrabold text-white"
          style={{
            width: avSize,
            height: avSize,
            fontSize: avSize * 0.34,
            borderColor: tier.color,
            background: src ? "transparent" : `${tier.color}20`,
            boxShadow: place === 1 ? `0 0 28px ${tier.glow}, 0 0 0 4px ${CARD}` : `0 0 14px ${tier.glow}, 0 0 0 3px ${CARD}`,
          }}
        >
          {src ? (
            <img src={src} alt={entry.displayName} className="size-full object-cover" />
          ) : (
            <span style={{ color: tier.color }}>{entry.displayName.slice(0, 2).toUpperCase()}</span>
          )}
        </div>
      </div>

      {/* Name + tier (chip opens Status modal for you) */}
      <div className="flex flex-col items-center gap-1.5 text-center">
        <p
          className="max-w-[110px] truncate text-[12px] font-extrabold tracking-tight sm:text-[13px]"
          style={{ color: place === 1 ? TEXT : "rgba(232,228,240,0.85)" }}
        >
          {entry.isCurrentUser ? "You" : entry.displayName}
        </p>
        <TierChip xp={entry.totalXp} onClick={entry.isCurrentUser ? onOpenStatus : undefined} />
        <p className="text-[15px] font-extrabold tabular-nums tracking-tight sm:text-[17px]" style={{ color: tier.color }}>
          {xp.toLocaleString()}
          <span className="ml-1 text-[9px] font-bold" style={{ color: MUTED }}>XP</span>
        </p>
      </div>

      {/* Pedestal */}
      <div
        className="relative w-full overflow-hidden rounded-t-2xl border border-b-0"
        style={{
          height: pedH,
          background: `linear-gradient(to top, ${tier.color}2e, ${tier.color}08)`,
          borderColor: `${tier.color}38`,
        }}
      >
        {place === 1 && (
          <div
            className="lb2-shine absolute inset-0 opacity-40"
            style={{ backgroundImage: `linear-gradient(100deg, transparent 30%, ${tier.color}30 50%, transparent 70%)` }}
          />
        )}
        <span
          className="absolute inset-0 flex items-center justify-center text-[44px] font-extrabold tabular-nums"
          style={{ color: tier.color, opacity: 0.28 }}
        >
          {place}
        </span>
      </div>
    </div>
  );
}

// ─── Ladder row ───────────────────────────────────────────────────────────────
function LadderRow({ entry, gap, leaderXp, index, fallbackSrc, onOpenStatus }: {
  entry: LeaderboardEntry;
  gap: number | null;
  leaderXp: number;
  index: number;
  fallbackSrc?: string | null;
  onOpenStatus: () => void;
}) {
  const barPct = leaderXp > 0 ? Math.max(4, Math.round((entry.totalXp / leaderXp) * 100)) : 0;
  return (
    <div
      className="lb2-row relative grid grid-cols-[40px_minmax(0,1fr)_76px] items-center gap-3 border-b px-4 py-3 sm:grid-cols-[52px_minmax(0,1fr)_116px_68px_104px_72px]"
      style={{
        borderColor: "rgba(255,255,255,0.04)",
        background: entry.isCurrentUser ? "rgba(239,57,118,0.06)" : "transparent",
        animation: `lb2FadeUp 0.4s ease ${Math.min(index, 12) * 0.035}s both`,
      }}
    >
      {entry.isCurrentUser && (
        <span className="absolute bottom-0 left-0 top-0 w-[3px]" style={{ background: GRAD }} />
      )}

      {/* Rank */}
      <span
        className="text-[13px] font-extrabold tabular-nums"
        style={{ color: entry.rank <= 10 ? TEXT : "rgba(232,228,240,0.35)" }}
      >
        {entry.rank}
      </span>

      {/* Player */}
      <div className="flex min-w-0 items-center gap-2.5">
        <Avatar entry={entry} fallbackSrc={fallbackSrc} />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[12.5px] font-bold" style={{ color: entry.isCurrentUser ? P : TEXT }}>
              {entry.isCurrentUser ? "You" : entry.displayName}
            </p>
            {entry.isVip && (
              <span
                className="rounded-full border px-1.5 py-px text-[7px] font-bold uppercase"
                style={{ background: "rgba(239,57,118,0.12)", borderColor: "rgba(239,57,118,0.3)", color: P }}
              >
                VIP
              </span>
            )}
          </div>
          <p className="text-[9px] font-bold tabular-nums" style={{ color: MUTED }}>Lvl {entry.level}</p>
        </div>
      </div>

      {/* Tier — clickable for you */}
      <div className="hidden sm:block">
        <TierChip xp={entry.totalXp} onClick={entry.isCurrentUser ? onOpenStatus : undefined} />
      </div>

      {/* Streak */}
      <div className="hidden sm:block">
        <StreakCell days={entry.currentStreak} />
      </div>

      {/* XP + leader-relative bar */}
      <div className="flex flex-col items-end gap-1">
        <span className="text-[12.5px] font-extrabold tabular-nums" style={{ color: TEXT }}>
          {fmt(entry.totalXp)}
        </span>
        <div className="h-1 w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.07)" }}>
          <div
            className="h-full rounded-full transition-all duration-1000 ease-out"
            style={{ width: `${barPct}%`, background: entry.isCurrentUser ? GRAD : `linear-gradient(90deg, ${V}, ${getTierFromXp(entry.totalXp).color})` }}
          />
        </div>
      </div>

      {/* Gap to rank above */}
      <div className="hidden justify-end sm:flex">
        {gap !== null ? (
          <span
            className="rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums"
            style={{ background: "rgba(255,255,255,0.03)", borderColor: BORDER, color: MUTED }}
            title="XP needed to overtake the rank above"
          >
            −{fmt(gap)}
          </span>
        ) : (
          <span
            className="rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em]"
            style={{ background: "rgba(251,191,36,0.12)", color: "#fbbf24" }}
          >
            Leader
          </span>
        )}
      </div>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
interface LeaderboardTabProps {
  entries: LeaderboardEntry[];
  currentUserId: string;
  seasonId: number | string;
  /** Profile picture of the signed-in user — used when the entry has no avatarUrl */
  currentUserAvatar?: string | null;
}

export default function LeaderboardTab({ entries, currentUserId, currentUserAvatar = null }: LeaderboardTabProps) {
  const [mounted, setMounted] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 150);
    return () => clearTimeout(t);
  }, []);

  const sorted = useMemo(() => [...entries].sort((a, b) => a.rank - b.rank), [entries]);
  const leaderXp = sorted[0]?.totalXp ?? 0;
  const top3   = sorted.filter((e) => e.rank <= 3);
  const ladder = sorted.filter((e) => e.rank > 3);
  const me     = sorted.find((e) => e.isCurrentUser) ?? null;
  const above  = me ? sorted.find((e) => e.rank === me.rank - 1) ?? null : null;
  const below  = me ? sorted.find((e) => e.rank === me.rank + 1) ?? null : null;

  const gapFor = (e: LeaderboardEntry) => {
    const prev = sorted.find((s) => s.rank === e.rank - 1);
    return prev ? prev.totalXp - e.totalXp : null;
  };

  const climbPct = me && above ? Math.min(100, Math.round((me.totalXp / above.totalXp) * 100)) : 100;
  const openStatus = () => setShowStatus(true);

  if (sorted.length === 0) {
    return (
      <div
        className="flex flex-col items-center gap-4 rounded-2xl border py-24 text-center"
        style={{ background: CARD, borderColor: BORDER, animation: "lb2FadeUp 0.5s ease both" }}
      >
        <style>{LB2_STYLES}</style>
        <div className="flex size-16 items-center justify-center rounded-2xl border text-3xl" style={{ background: "rgba(124,58,237,0.07)", borderColor: BORDER }}>
          🏆
        </div>
        <div>
          <p className="text-[16px] font-extrabold tracking-tight" style={{ color: TEXT }}>No rankings yet</p>
          <p className="mt-1 text-[13px]" style={{ color: MUTED }}>Complete quests to claim the first spot</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5" style={{ fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif" }}>
      <style>{LB2_STYLES}</style>

      {/* ── Slim live-standings strip ── */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-1"
        style={{ animation: "lb2FadeUp 0.4s ease both" }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em]"
            style={{ background: "rgba(74,222,128,0.07)", borderColor: "rgba(74,222,128,0.25)", color: "#4ade80" }}
          >
            <span className="size-1.5 rounded-full" style={{ background: "#4ade80", animation: "lb2Pulse 1.8s ease-in-out infinite" }} />
            Live Standings
          </span>
          <span className="text-[11px]" style={{ color: MUTED }}>
            {sorted.length} fan{sorted.length !== 1 ? "s" : ""} competing this season
          </span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(232,228,240,0.25)" }}>
          🏆 Top 3 earn bonus rewards
        </span>
      </div>

      {/* ── Top 3 podium ── */}
      <div className="flex items-end gap-3 px-1 pt-6 sm:gap-5">
        {top3[1] && <PodiumCard entry={top3[1]} place={2} delay={0.15} fallbackSrc={currentUserAvatar} onOpenStatus={openStatus} />}
        {top3[0] && <PodiumCard entry={top3[0]} place={1} delay={0.05} fallbackSrc={currentUserAvatar} onOpenStatus={openStatus} />}
        {top3[2] && <PodiumCard entry={top3[2]} place={3} delay={0.25} fallbackSrc={currentUserAvatar} onOpenStatus={openStatus} />}
      </div>

      {/* ── Ladder table ── */}
      <div
        className="overflow-hidden rounded-2xl border"
        style={{ borderColor: BORDER, background: CARD, animation: "lb2FadeUp 0.5s ease 0.3s both" }}
      >
        <div
          className="grid grid-cols-[40px_minmax(0,1fr)_76px] items-center gap-3 border-b px-4 py-2.5 sm:grid-cols-[52px_minmax(0,1fr)_116px_68px_104px_72px]"
          style={{ borderColor: BORDER, background: SURF }}
        >
          <span className="text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(232,228,240,0.25)" }}>Rank</span>
          <span className="text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(232,228,240,0.25)" }}>Player</span>
          <span className="hidden text-[9px] font-bold uppercase tracking-[0.16em] sm:block" style={{ color: "rgba(232,228,240,0.25)" }}>Tier</span>
          <span className="hidden text-[9px] font-bold uppercase tracking-[0.16em] sm:block" style={{ color: "rgba(232,228,240,0.25)" }}>Streak</span>
          <span className="text-right text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(232,228,240,0.25)" }}>XP</span>
          <span className="hidden text-right text-[9px] font-bold uppercase tracking-[0.16em] sm:block" style={{ color: "rgba(232,228,240,0.25)" }}>To Next</span>
        </div>

        {ladder.map((entry, i) => (
          <LadderRow key={entry.userId} entry={entry} gap={gapFor(entry)} leaderXp={leaderXp} index={i} fallbackSrc={currentUserAvatar} onOpenStatus={openStatus} />
        ))}

        {ladder.length === 0 && (
          <p className="px-4 py-8 text-center text-[12px]" style={{ color: MUTED }}>
            Only the podium so far — be the fourth name on this ladder.
          </p>
        )}
      </div>

      {/* ── Sticky "your rank" climb bar ── */}
      {me && (
        <div className="sticky bottom-3 z-20" style={{ animation: "lb2FadeUp 0.5s ease 0.4s both" }}>
          <div
            className="flex items-center gap-3.5 rounded-2xl border px-4 py-3"
            style={{
              background: "rgba(12,12,24,0.85)",
              borderColor: me.rank === 1 ? "rgba(251,191,36,0.4)" : "rgba(239,57,118,0.35)",
              backdropFilter: "blur(16px)",
              boxShadow: me.rank === 1 ? "0 8px 32px rgba(251,191,36,0.15)" : "0 8px 32px rgba(239,57,118,0.15)",
            }}
          >
            <div
              className="flex size-10 flex-shrink-0 items-center justify-center rounded-xl text-[13px] font-extrabold tabular-nums text-white"
              style={{ background: me.rank === 1 ? "linear-gradient(135deg,#fbbf24,#f59e0b)" : GRAD, boxShadow: "0 4px 14px rgba(124,58,237,0.35)" }}
            >
              #{me.rank}
            </div>

            <Avatar entry={me} size={36} fallbackSrc={currentUserAvatar} />

            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <p className="truncate text-[11px] font-bold" style={{ color: TEXT }}>
                  {me.rank === 1
                    ? <>👑 You&apos;re leading the season{below ? ` by ${fmt(me.totalXp - below.totalXp)} XP` : ""}</>
                    : above
                      ? <>{fmt(above.totalXp - me.totalXp)} XP to #{above.rank} · <span style={{ color: MUTED }}>{above.displayName}</span></>
                      : "Climb the ladder"}
                </p>
                <span className="flex-shrink-0 text-[11px] font-extrabold tabular-nums" style={{ color: P }}>
                  {me.totalXp.toLocaleString()} XP
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
                <div
                  className="h-full rounded-full transition-all duration-1000 ease-out"
                  style={{
                    width: mounted ? (me.rank === 1 ? "100%" : `${climbPct}%`) : "0%",
                    background: me.rank === 1 ? "linear-gradient(90deg,#fbbf24,#f59e0b)" : GRAD,
                    boxShadow: "0 0 8px rgba(239,57,118,0.4)",
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <p className="text-center text-[10px]" style={{ color: "rgba(232,228,240,0.2)" }}>
        Standings reset at season end · XP earned from quests, subscriptions &amp; Fan Pass purchases
      </p>

      {/* ── Fan Status modal (opened from your tier chip) ── */}
      {showStatus && (
        <StatusModal xp={me?.totalXp ?? 0} onClose={() => setShowStatus(false)} />
      )}
    </div>
  );
}