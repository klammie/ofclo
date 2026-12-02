"use client";
import Image from "next/image";
// components/messages/CreatorQuickList.tsx
import { useRouter } from "next/navigation";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const BORDER = "rgba(124,58,237,0.10)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

const CQL_STYLES = `
  @keyframes cqlFadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes cqlPulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.5; }
  }
  @keyframes cqlSparkle {
    0%, 100% { transform: scale(1); }
    50%      { transform: scale(1.15); }
  }

  .cql-row {
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .cql-row:hover {
    background: rgba(124,58,237,0.06);
    transform: translateX(2px);
  }
  .cql-row:active {
    transform: translateX(2px) scale(0.98);
  }

  .cql-strip-item {
    transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .cql-strip-item:active {
    transform: scale(0.92);
  }

  .cql-subscribe-chip {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .cql-row:hover .cql-subscribe-chip {
    background: rgba(124,58,237,0.18);
    color: #a78bfa;
  }
`;

const PLACEHOLDER_GRADS = [
  "linear-gradient(135deg,#7c3aed,#ef3976)",
  "linear-gradient(135deg,#0ea5e9,#7c3aed)",
  "linear-gradient(135deg,#f59e0b,#ef3976)",
  "linear-gradient(135deg,#4ade80,#06b6d4)",
];
function placeholderGrad(id: string) {
  return PLACEHOLDER_GRADS[
    id.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % PLACEHOLDER_GRADS.length
  ];
}

interface Subscription {
  creatorUserId:    string;
  creatorName:      string;
  creatorAvatarUrl?: string | null;
  creatorUsername?:  string | null;
}
interface Conversation {
  conversationId?:     string;
  id?:                 string;
  otherUser?: {
    id:       string;
    name:     string;
    avatarUrl?: string | null;
    username?:  string | null;
  };
  unreadCount?:        number;
  unreadCountUser1?:   number;
  unreadCountUser2?:   number;
  participant1Id?:     string;
}
interface SuggestedCreator {
  id?:        string;
  userId:     string;
  name:       string;
  username:   string;
  avatarUrl?: string | null;
}
interface CreatorQuickListProps {
  subscriptions:     Subscription[];
  conversations:     Conversation[];
  suggestedCreators?: SuggestedCreator[];
  mobileStrip?:      boolean;
  currentUserId?:    string;
}

export default function CreatorQuickList({
  subscriptions,
  conversations,
  suggestedCreators = [],
  mobileStrip,
  currentUserId,
}: CreatorQuickListProps) {
  const router = useRouter();

  // Build unread map from conversations: otherUserId → unreadCount
  const unreadMap: Record<string, number> = {};
  for (const conv of conversations) {
    const otherId = conv.otherUser?.id;
    if (!otherId) continue;
    const unread = conv.unreadCount ?? 0;
    unreadMap[otherId] = (unreadMap[otherId] ?? 0) + unread;
  }

  const subbedUserIds = new Set(subscriptions.map((s) => s.creatorUserId));
  const filteredSuggested = suggestedCreators.filter(
    (c) => !subbedUserIds.has(c.userId) && !subbedUserIds.has(c.id ?? "")
  );

  const handleMessage = (userId: string) => {
    router.push(`/dashboard/user/message/${userId}`);
  };

  // ── Mobile strip ──────────────────────────────────────────────────────────
  if (mobileStrip) {
    const allCreators = [
      ...subscriptions.map((s) => ({
        userId:    s.creatorUserId,
        name:      s.creatorName,
        avatarUrl: s.creatorAvatarUrl ?? null,
        username:  s.creatorUsername  ?? null,
        suggested: false,
      })),
      ...filteredSuggested.map((c) => ({
        userId:    c.userId,
        name:      c.name,
        avatarUrl: c.avatarUrl ?? null,
        username:  c.username  ?? null,
        suggested: true,
      })),
    ];

    return (
      <div
        className="flex gap-4 overflow-x-auto pb-2 snap-x"
        style={{ scrollbarWidth: "none", animation: "cqlFadeUp 0.4s ease both" }}
      >
        <style>{CQL_STYLES}</style>
        {allCreators.map((c) => {
          const unread = unreadMap[c.userId] ?? 0;
          return (
            <button
              key={c.userId}
              onClick={() => handleMessage(c.userId)}
              className="cql-strip-item flex flex-col items-center gap-1.5 shrink-0 snap-start"
              style={{ background: "none", border: "none", cursor: "pointer" }}
            >
              <div className="relative">
                <div
                  className="size-14 rounded-full overflow-hidden flex items-center justify-center font-bold text-white text-[18px] transition-transform duration-200"
                  style={{
                    background: c.avatarUrl ? "transparent" : placeholderGrad(c.userId),
                    border: `2.5px solid ${unread > 0 ? P : "rgba(124,58,237,0.3)"}`,
                    boxShadow: unread > 0 ? `0 0 14px rgba(239,57,118,0.3)` : "none",
                  }}
                >
                  {c.avatarUrl ? (
                    <Image src={c.avatarUrl} alt={c.name} width={56} height={56} className="size-full object-cover" />
                  ) : (
                    c.name.charAt(0).toUpperCase()
                  )}
                </div>
                {unread > 0 && (
                  <span
                    className="absolute -top-0.5 -right-0.5 min-w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white px-1 tabular-nums"
                    style={{ background: P, boxShadow: "0 0 0 2px #121222", animation: "cqlPulse 2s ease-in-out infinite" }}
                  >
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
                {c.suggested && (
                  <span
                    className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full flex items-center justify-center text-[8px]"
                    style={{ background: GRAD, boxShadow: "0 0 0 2px #121222", animation: "cqlSparkle 2.4s ease-in-out infinite" }}
                  >
                    ✨
                  </span>
                )}
              </div>
              <p
                className="text-[10px] font-bold truncate w-14 text-center"
                style={{ color: unread > 0 ? TEXT : MUTED }}
              >
                {c.name.split(" ")[0]}
              </p>
            </button>
          );
        })}
      </div>
    );
  }

  // ── Desktop sidebar ────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full" style={{ fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif" }}>
      <style>{CQL_STYLES}</style>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b shrink-0" style={{ borderColor: BORDER }}>
        <p className="text-[13px] font-extrabold tracking-tight" style={{ color: TEXT }}>Creators</p>
        <span
          className="rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums"
          style={{ background: "rgba(124,58,237,0.12)", color: "#a78bfa" }}
        >
          {subscriptions.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
        {/* ── Subscribed creators ── */}
        {subscriptions.length > 0 && (
          <div>
            <p className="px-4 pt-3.5 pb-1.5 text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(232,228,240,0.25)" }}>
              Subscribed
            </p>
            {subscriptions.map((sub, i) => {
              const unread = unreadMap[sub.creatorUserId] ?? 0;
              return (
                <button
                  key={sub.creatorUserId}
                  onClick={() => handleMessage(sub.creatorUserId)}
                  className="cql-row w-full flex items-center gap-3 px-4 py-3 text-left"
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    animation: `cqlFadeUp 0.4s ease ${Math.min(i, 8) * 0.04}s both`,
                  }}
                >
                  <div className="relative shrink-0">
                    <div
                      className="size-10 rounded-full overflow-hidden flex items-center justify-center font-bold text-white text-[13px]"
                      style={{
                        background: sub.creatorAvatarUrl ? "transparent" : placeholderGrad(sub.creatorUserId),
                        border: `2px solid ${unread > 0 ? P : "rgba(124,58,237,0.25)"}`,
                        boxShadow: unread > 0 ? `0 0 10px rgba(239,57,118,0.28)` : "none",
                      }}
                    >
                      {sub.creatorAvatarUrl ? (
                        <Image src={sub.creatorAvatarUrl} alt={sub.creatorName} width={40} height={40} className="size-full object-cover" />
                      ) : (
                        sub.creatorName.charAt(0).toUpperCase()
                      )}
                    </div>
                    {unread > 0 && (
                      <span
                        className="absolute -top-0.5 -right-0.5 min-w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white px-1 tabular-nums"
                        style={{ background: P, boxShadow: "0 0 0 2px #121222" }}
                      >
                        {unread > 9 ? "9+" : unread}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-[13px] font-bold truncate tracking-tight"
                      style={{ color: unread > 0 ? TEXT : "rgba(232,228,240,0.8)" }}
                    >
                      {sub.creatorName}
                    </p>
                    {sub.creatorUsername && (
                      <p className="text-[10px] truncate" style={{ color: MUTED }}>@{sub.creatorUsername}</p>
                    )}
                  </div>
                  {unread > 0 && (
                    <span
                      className="shrink-0 min-w-5 h-5 rounded-full flex items-center justify-center px-1.5 text-[9px] font-bold text-white tabular-nums"
                      style={{ background: GRAD, boxShadow: "0 2px 8px rgba(124,58,237,0.35)" }}
                    >
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* ── Suggested creators ── */}
        {filteredSuggested.length > 0 && (
          <div>
            <p className="px-4 pt-4 pb-1.5 text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(232,228,240,0.25)" }}>
              ✨ Suggested
            </p>
            {filteredSuggested.map((c, i) => (
              <button
                key={c.userId}
                onClick={() => handleMessage(c.userId)}
                className="cql-row w-full flex items-center gap-3 px-4 py-3 text-left"
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  animation: `cqlFadeUp 0.4s ease ${Math.min(i, 8) * 0.04 + 0.1}s both`,
                }}
              >
                <div className="relative shrink-0">
                  <div
                    className="size-10 rounded-full overflow-hidden flex items-center justify-center font-bold text-white text-[13px]"
                    style={{
                      background: c.avatarUrl ? "transparent" : placeholderGrad(c.userId),
                      border: "2px solid rgba(124,58,237,0.2)",
                    }}
                  >
                    {c.avatarUrl ? (
                      <Image src={c.avatarUrl} alt={c.name} width={40} height={40} className="size-full object-cover" />
                    ) : (
                      c.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span
                    className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full flex items-center justify-center text-[8px]"
                    style={{ background: GRAD, boxShadow: "0 0 0 2px #121222", animation: "cqlSparkle 2.4s ease-in-out infinite" }}
                  >
                    ✨
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-bold truncate tracking-tight" style={{ color: "rgba(232,228,240,0.7)" }}>
                    {c.name}
                  </p>
                  <p className="text-[10px] truncate" style={{ color: MUTED }}>@{c.username}</p>
                </div>
                <span
                  className="cql-subscribe-chip shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold"
                  style={{ background: "rgba(124,58,237,0.08)", color: "#a78bfa" }}
                >
                  Subscribe
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Empty */}
        {subscriptions.length === 0 && filteredSuggested.length === 0 && (
          <div className="flex flex-col items-center gap-3 px-4 py-12 text-center" style={{ animation: "cqlFadeUp 0.5s ease both" }}>
            <span className="text-3xl">👥</span>
            <p className="text-[13px] font-bold" style={{ color: TEXT }}>No creators yet</p>
            <p className="text-[11px] leading-relaxed" style={{ color: MUTED }}>
              Subscribe to creators to message them
            </p>
          </div>
        )}
      </div>
    </div>
  );
}