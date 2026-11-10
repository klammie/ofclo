"use client";
import { useEffect, useState } from "react";
import type { Quest, QuestCategory, DashboardUser } from "@/lib/types";

// ─── Theme ───────────────────────────────────────────────────────────────────
const P = "#ef3976";
const V = "#7c3aed";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const BORDER = "rgba(124,58,237,0.12)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

const CATEGORY_LABELS: Record<QuestCategory, string> = {
  daily: "Daily", weekly: "Weekly", season: "Season",
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const QS_STYLES = `
  @keyframes qsFadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes qsPop {
    0%   { transform: scale(0); }
    60%  { transform: scale(1.25); }
    100% { transform: scale(1); }
  }
  @keyframes qsSpinSlow {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  @keyframes qsTrophy {
    0%, 100% { transform: translateY(0); }
    50%      { transform: translateY(-6px); }
  }
  @keyframes qsShimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }

  .qs-card {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .qs-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 32px rgba(0,0,0,0.3);
  }
  .qs-fill-done {
    background-size: 200% 100%;
    animation: qsShimmer 2.5s linear infinite;
  }
`;

function xpColor(xp: number): string {
  if (xp >= 150) return "#fbbf24";
  if (xp >= 100) return "#a78bfa";
  if (xp >= 50)  return "#38bdf8";
  return P;
}

// ─── Battle pass track node ───────────────────────────────────────────────────
function TrackNode({ quest, isLast, isVip, index }: {
  quest: Quest; isLast: boolean; isVip: boolean; index: number;
}) {
  const isDone      = quest.status === "completed";
  const isActive    = !isDone && quest.progress > 0;
  const effectiveXp = isVip && quest.isVipBonus ? quest.xpReward * 2 : quest.xpReward;
  const nodeColor   = xpColor(effectiveXp);

  return (
    <div className="flex items-start gap-4" style={{ animation: `qsFadeUp 0.5s ease ${Math.min(index, 8) * 0.06}s both` }}>
      {/* Node + connector */}
      <div className="flex flex-col items-center shrink-0" style={{ width: 44 }}>
        <div
          className="relative z-10 flex size-11 items-center justify-center rounded-full border-2 text-[18px] transition-all duration-300"
          style={{
            background:  isDone ? `${nodeColor}25` : isActive ? `${nodeColor}15` : "rgba(255,255,255,0.04)",
            borderColor: isDone ? nodeColor : isActive ? `${nodeColor}80` : "rgba(255,255,255,0.1)",
            boxShadow:   isDone ? `0 0 18px ${nodeColor}55` : isActive ? `0 0 10px ${nodeColor}35` : "none",
          }}
        >
          {isDone ? (
            <svg
              width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke={nodeColor} strokeWidth="2.5" strokeLinecap="round"
              style={{ animation: "qsPop 0.4s cubic-bezier(0.175,0.885,0.32,1.275) both" }}
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
          ) : (
            <span>{quest.icon}</span>
          )}
          {isActive && (
            <div className="absolute inset-0 animate-ping rounded-full opacity-20" style={{ background: nodeColor }} />
          )}
        </div>
        {!isLast && (
          <div
            className="mt-1 w-0.5 min-h-8 flex-1 rounded-full"
            style={{ background: isDone ? `${nodeColor}55` : "rgba(255,255,255,0.08)" }}
          />
        )}
      </div>

      {/* Quest card */}
      <div
        className="qs-card mb-4 flex-1 overflow-hidden rounded-2xl border"
        style={{
          background:  isDone ? `${nodeColor}08` : isActive ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.02)",
          borderColor: isDone ? `${nodeColor}35` : isActive ? `${nodeColor}45` : BORDER,
          opacity:     isDone ? 0.85 : 1,
        }}
      >
        {isActive && !isDone && <div className="h-0.5" style={{ background: GRAD }} />}

        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="mb-0.5 flex flex-wrap items-center gap-2">
                <p
                  className="text-[13px] font-bold"
                  style={{ color: isDone ? "rgba(232,228,240,0.4)" : TEXT, textDecoration: isDone ? "line-through" : "none" }}
                >
                  {quest.title}
                </p>
                {quest.isVipBonus && (
                  <span
                    className="rounded-full border px-1.5 py-0.5 text-[8px] font-bold"
                    style={{ background: "rgba(251,191,36,0.12)", borderColor: "rgba(251,191,36,0.3)", color: "#fbbf24" }}
                  >
                    {isVip ? "VIP 2×" : "VIP"}
                  </span>
                )}
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: MUTED }}>{quest.description}</p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span
                className="rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums"
                style={{ background: `${nodeColor}18`, borderColor: `${nodeColor}35`, color: nodeColor }}
              >
                +{effectiveXp} XP
              </span>
              {quest.coinReward > 0 && (
                <span
                  className="rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums"
                  style={{ background: "rgba(251,191,36,0.1)", borderColor: "rgba(251,191,36,0.2)", color: "#fbbf24" }}
                >
                  +{quest.coinReward} 💰
                </span>
              )}
            </div>
          </div>

          {/* Progress */}
          {!isDone && quest.target > 1 && (
            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-bold tabular-nums" style={{ color: MUTED }}>
                  {quest.current} / {quest.target}
                </span>
                <span className="text-[10px] font-bold tabular-nums" style={{ color: nodeColor }}>
                  {quest.progress}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${quest.progress}%`,
                    background: `linear-gradient(90deg, ${P}, ${nodeColor})`,
                    boxShadow: `0 0 6px ${nodeColor}50`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Completed */}
          {isDone && (
            <div className="mt-2.5 flex items-center gap-1.5">
              <div
                className="flex size-4 items-center justify-center rounded-full text-[8px] font-bold text-white"
                style={{ background: nodeColor }}
              >
                ✓
              </div>
              <span className="text-[10px] font-bold" style={{ color: nodeColor }}>
                Completed · +{effectiveXp} XP earned
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── MAIN ────────────────────────────────────────────────────────────────────
interface QuestsTabProps {
  user:    DashboardUser;
  quests:  Quest[];
  loading: boolean;
  error:   string | null;
}

export default function QuestsTab({ user, quests, loading, error }: QuestsTabProps) {
  // Live ticking clock for the rotation countdown
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const completedCount = quests.filter((q) => q.status === "completed").length;
  const totalCount     = quests.length;
  const pct            = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const totalXpLeft    = quests
    .filter((q) => q.status !== "completed")
    .reduce((s, q) => s + (user.isVip && q.isVipBonus ? q.xpReward * 2 : q.xpReward), 0);

  const sorted = [...quests].sort((a, b) => {
    const rank = (q: Quest) => (q.status === "completed" ? 2 : q.progress > 0 ? 0 : 1);
    return rank(a) - rank(b);
  });

  // Live countdown to midnight UTC
  const nextRotation = (() => {
    const d = new Date(now);
    const tomorrow = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1));
    const diff = Math.max(0, tomorrow.getTime() - d.getTime());
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return h > 0 ? `${h}h ${m}m` : `${m}m ${s}s`;
  })();

  if (loading) {
    return (
      <div className="flex flex-col gap-4 animate-pulse">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex items-start gap-4">
            <div className="size-11 shrink-0 rounded-full" style={{ background: "rgba(124,58,237,0.1)" }} />
            <div className="h-20 flex-1 rounded-2xl" style={{ background: "rgba(124,58,237,0.07)" }} />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-12 text-center">
        <p className="text-[13px] font-bold" style={{ color: TEXT }}>{error}</p>
      </div>
    );
  }

  const active    = sorted.filter((q) => q.status !== "completed");
  const completed = sorted.filter((q) => q.status === "completed");

  return (
    <div className="flex flex-col gap-5">
      <style>{QS_STYLES}</style>

      {/* Header + live countdown */}
      <div className="flex items-center justify-between" style={{ animation: "qsFadeUp 0.4s ease both" }}>
        <div className="flex items-center gap-2.5">
          <span
            className="flex size-8 items-center justify-center rounded-xl border text-[14px]"
            style={{ background: "rgba(124,58,237,0.08)", borderColor: "rgba(124,58,237,0.2)" }}
          >
            ⚡
          </span>
          <p className="text-[14px] font-extrabold tracking-tight" style={{ color: TEXT }}>Daily Quests</p>
        </div>
        <div
          className="flex items-center gap-1.5 rounded-full border px-3 py-1.5"
          style={{ background: "rgba(124,58,237,0.08)", borderColor: "rgba(124,58,237,0.22)" }}
        >
          <span className="text-[10px]" style={{ animation: "qsSpinSlow 4s linear infinite" }}>🔄</span>
          <span className="text-[10px] font-bold tabular-nums" style={{ color: MUTED }}>
            New quests in {nextRotation}
          </span>
        </div>
      </div>

      {/* Progress summary */}
      <div className="flex items-center justify-between" style={{ animation: "qsFadeUp 0.4s ease 0.05s both" }}>
        <p className="text-[11px]" style={{ color: MUTED }}>
          <span className="font-extrabold tabular-nums" style={{ color: TEXT }}>{completedCount}</span> of{" "}
          <span className="font-extrabold tabular-nums" style={{ color: TEXT }}>{totalCount}</span> daily quests done
          {totalXpLeft > 0 && (
            <span className="ml-2 font-bold" style={{ color: P }}>· {totalXpLeft.toLocaleString()} XP left</span>
          )}
        </p>
        {user.isVip && (
          <span
            className="rounded-full border px-2 py-0.5 text-[9px] font-bold"
            style={{ color: P, background: "rgba(239,57,118,0.1)", borderColor: "rgba(239,57,118,0.25)" }}
          >
            💎 VIP 2× Active
          </span>
        )}
      </div>

      {/* Track progress bar with checkpoints */}
      <div style={{ animation: "qsFadeUp 0.4s ease 0.1s both" }}>
        <div className="h-2.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
          <div
            className={`h-full rounded-full ${pct === 100 ? "qs-fill-done" : ""}`}
            style={{
              width: `${pct}%`,
              background: pct === 100 ? "linear-gradient(90deg,#fbbf24,#f59e0b,#fbbf24)" : `linear-gradient(90deg,${P},${V})`,
              boxShadow: pct === 100 ? "0 0 12px rgba(251,191,36,0.5)" : "0 0 8px rgba(239,57,118,0.4)",
              transition: "width 0.6s ease",
            }}
          />
        </div>
        <div className="mt-1.5 flex justify-between px-0.5">
          {[0, 25, 50, 75, 100].map((mark) => (
            <div key={mark} className="flex flex-col items-center gap-0.5">
              <div
                className="size-1 rounded-full transition-colors duration-500"
                style={{ background: pct >= mark ? P : "rgba(255,255,255,0.15)" }}
              />
              <span className="text-[8px] font-bold tabular-nums" style={{ color: "rgba(232,228,240,0.25)" }}>
                {mark}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Empty state */}
      {sorted.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="text-4xl">🎯</span>
          <p className="text-[14px] font-extrabold" style={{ color: TEXT }}>No daily quests yet</p>
          <p className="text-[12px]" style={{ color: MUTED }}>Check back soon — new quests drop regularly</p>
        </div>
      )}

      {/* Active track */}
      {active.length > 0 && (
        <div>
          <p className="mb-4 text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(232,228,240,0.25)" }}>
            Quest Track
          </p>
          {active.map((q, i) => (
            <TrackNode key={q.id} quest={q} isLast={i === active.length - 1 && completed.length === 0} isVip={user.isVip} index={i} />
          ))}
        </div>
      )}

      {/* Completed */}
      {completed.length > 0 && (
        <div>
          <div className="mb-4 flex items-center gap-3">
            <div className="h-px flex-1" style={{ background: "rgba(255,255,255,0.07)" }} />
            <span className="text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(232,228,240,0.25)" }}>
              Completed
            </span>
            <div className="h-px flex-1" style={{ background: "rgba(255,255,255,0.07)" }} />
          </div>
          {completed.map((q, i) => (
            <TrackNode key={q.id} quest={q} isLast={i === completed.length - 1} isVip={user.isVip} index={i} />
          ))}
        </div>
      )}

      {/* All done celebration */}
      {pct === 100 && totalCount > 0 && (
        <div
          className="rounded-3xl border p-5 text-center"
          style={{
            background: "linear-gradient(135deg, rgba(251,191,36,0.1), rgba(245,158,11,0.05))",
            borderColor: "rgba(251,191,36,0.3)",
            animation: "qsFadeUp 0.5s ease both",
          }}
        >
          <div className="mb-2 text-4xl" style={{ animation: "qsTrophy 2s ease-in-out infinite" }}>🏆</div>
          <p className="text-[15px] font-extrabold" style={{ color: TEXT }}>All Daily Quests Done!</p>
          <p className="mt-1 text-[11px]" style={{ color: MUTED }}>Come back tomorrow for new quests</p>
        </div>
      )}
    </div>
  );
}