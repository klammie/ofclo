"use client";
import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const BORDER = "rgba(124,58,237,0.10)";
const BORDER_STRONG = "rgba(124,58,237,0.20)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

const LIST_STYLES = `
  @keyframes clFadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes clFloat {
    0%, 100% { transform: translateY(0); }
    50%      { transform: translateY(-6px); }
  }
  @keyframes clPulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.45; }
  }

  .cl-row-idle {
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .cl-row-idle:hover {
    background: rgba(124,58,237,0.06);
    transform: translateX(2px);
  }
  .cl-row-idle:active,
  .cl-row-active:active {
    transform: scale(0.985);
  }
  .cl-row-active {
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .cl-input {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .cl-input:focus {
    border-color: rgba(124,58,237,0.45) !important;
    box-shadow: 0 0 0 3px rgba(124,58,237,0.08);
    background: rgba(255,255,255,0.05) !important;
  }
  .cl-input::placeholder { color: rgba(232,228,240,0.28); }
`;

// ─── Types ───────────────────────────────────────────────────────────────────
interface Conversation {
  id:                  string;
  conversationId?:     string;
  participant1Id:      string;
  participant2Id:      string;
  lastMessageContent:  string | null;
  lastMessageAt:       string | Date | null;
  lastMessageSenderId: string | null;
  unreadCount?:        number;
  unreadCountUser1:    number;
  unreadCountUser2:    number;
  otherUser?: {
    id:        string;
    name:      string;
    username?: string;
    avatarUrl?: string | null;
    image?:    string | null;
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function relTime(date: string | Date | null): string {
  if (!date) return "";
  let d: Date;
  if (date instanceof Date) {
    d = date;
  } else {
    const normalized = String(date)
      .replace(" ", "T")
      .replace(/(.\d{3})\d+/, "$1")
      .replace(/([+-]\d{2}:\d{2})?$/, (tz) => tz || "Z");
    d = new Date(normalized);
  }
  if (isNaN(d.getTime())) return "";
  const diff = Date.now() - d.getTime();
  const m    = Math.floor(diff / 60000);
  const h    = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (m < 1)    return "just now";
  if (m < 60)   return `${m}m ago`;
  if (h < 24)   return `${h}h ago`;
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const GRADIENTS = [
  "linear-gradient(135deg,#7c3aed,#ef3976)",
  "linear-gradient(135deg,#0ea5e9,#7c3aed)",
  "linear-gradient(135deg,#f59e0b,#ef3976)",
  "linear-gradient(135deg,#4ade80,#06b6d4)",
];
function avatarGrad(id: string) {
  return GRADIENTS[id.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % GRADIENTS.length];
}

// ─── Conversation row ─────────────────────────────────────────────────────────
function ConversationRow({ conv, currentUserId, isActive, onClick, index }: {
  conv: Conversation; currentUserId: string; isActive: boolean; onClick: () => void; index: number;
}) {
  const other = conv.otherUser;
  const unread = (() => {
    if (conv.unreadCount !== undefined && conv.unreadCount !== null) return conv.unreadCount;
    const isP1 = conv.participant1Id === currentUserId;
    return isP1 ? (conv.unreadCountUser1 ?? 0) : (conv.unreadCountUser2 ?? 0);
  })();
  const hasUnread = unread > 0;
  const senderPrefix = conv.lastMessageSenderId === currentUserId ? "You: " : "";

  if (!other) return null;

  return (
    <button
      onClick={onClick}
      className={`relative flex w-full items-center gap-3 px-4 py-3.5 text-left ${isActive ? "cl-row-active" : "cl-row-idle"}`}
      style={{
        background: isActive ? "rgba(124,58,237,0.10)" : "transparent",
        border: "none",
        cursor: "pointer",
        animation: `clFadeUp 0.4s ease ${Math.min(index, 10) * 0.03}s both`,
      }}
    >
      {/* Active indicator */}
      {isActive && (
        <span className="absolute left-0 top-2.5 bottom-2.5 w-0.75 rounded-r-full" style={{ background: GRAD }} />
      )}

      {/* Avatar */}
      <div className="relative shrink-0">
        <div
          className="size-11 overflow-hidden rounded-full flex items-center justify-center font-bold text-white text-[15px] transition-transform duration-200"
          style={{
            background: other.avatarUrl ? "transparent" : avatarGrad(other.id),
            border: hasUnread ? `2px solid ${P}` : `2px solid rgba(124,58,237,0.25)`,
            boxShadow: hasUnread ? `0 0 12px rgba(239,57,118,0.3)` : "none",
          }}
        >
          {other.avatarUrl ? (
            <Image src={other.avatarUrl} alt={other.name} width={44} height={44} className="size-full object-cover" />
          ) : (
            other.name.charAt(0).toUpperCase()
          )}
        </div>
        {hasUnread && (
          <span
            className="absolute -right-0.5 -top-0.5 size-3.5 rounded-full border-2"
            style={{ background: P, borderColor: "#121222", animation: "clPulse 2s ease-in-out infinite" }}
          />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5 gap-2">
          <p
            className="text-[13px] font-bold truncate tracking-tight"
            style={{ color: hasUnread ? TEXT : "rgba(232,228,240,0.75)" }}
          >
            {other.name}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            {conv.lastMessageAt && (
              <span className="text-[10px] font-bold tabular-nums" style={{ color: hasUnread ? P : "rgba(232,228,240,0.3)" }}>
                {relTime(conv.lastMessageAt)}
              </span>
            )}
            {hasUnread && (
              <span
                className="min-w-5 h-5 rounded-full flex items-center justify-center px-1.5 text-[9px] font-bold text-white tabular-nums"
                style={{ background: GRAD, boxShadow: "0 2px 8px rgba(124,58,237,0.35)" }}
              >
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </div>
        </div>
        <p
          className="text-[12px] truncate leading-relaxed"
          style={{
            color: hasUnread ? "rgba(232,228,240,0.7)" : MUTED,
            fontWeight: hasUnread ? 600 : 400,
          }}
        >
          {conv.lastMessageContent ? `${senderPrefix}${conv.lastMessageContent}` : "Start a conversation…"}
        </p>
      </div>

      <svg
        className="shrink-0 opacity-20 lg:hidden"
        width="14" height="14" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      >
        <path d="M9 18l6-6-6-6" />
      </svg>
    </button>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center" style={{ animation: "clFadeUp 0.5s ease both" }}>
      <div
        className="flex size-16 items-center justify-center rounded-2xl border text-[28px]"
        style={{ background: "rgba(124,58,237,0.07)", borderColor: BORDER, animation: "clFloat 4s ease-in-out infinite" }}
      >
        💬
      </div>
      <div>
        <p className="text-[14px] font-bold tracking-tight" style={{ color: TEXT }}>No conversations yet</p>
        <p className="mt-1 text-[12px] leading-relaxed" style={{ color: MUTED }}>
          Subscribe to a creator and send them a message
        </p>
      </div>
      <Link
        href="/dashboard/user/discover"
        className="rounded-xl px-5 py-2.5 text-[12px] font-bold text-white transition-all hover:-translate-y-0.5 hover:shadow-lg active:scale-95"
        style={{ background: GRAD, boxShadow: "0 6px 18px rgba(124,58,237,0.28)", textDecoration: "none" }}
      >
        Discover Creators →
      </Link>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
interface ConversationListProps {
  conversations: Conversation[];
  currentUserId: string;
}

export function ConversationList({ conversations, currentUserId }: ConversationListProps) {
  const router = useRouter();
  const [search, setSearch]       = useState("");
  const [activeId, setActiveId]   = useState<string | null>(null);
  const [localConvs, setLocalConvs] = useState(conversations);

  const filtered = localConvs.filter((c) =>
    !search || c.otherUser?.name.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    setLocalConvs(conversations);
  }, [conversations]);

  const handleOpen = useCallback((conv: Conversation) => {
    setActiveId(conv.conversationId ?? conv.id);
    setLocalConvs((prev) => prev.map((c) => {
      const cId  = c.conversationId ?? c.id;
      const convId = conv.conversationId ?? conv.id;
      if (cId !== convId) return c;
      return { ...c, unreadCount: 0, unreadCountUser1: 0, unreadCountUser2: 0 };
    }));
    fetch("/api/messages/read", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ fromUserId: conv.otherUser?.id }),
    }).catch(() => {});
    router.push(`/dashboard/user/message/${conv.otherUser?.id}`);
  }, [router]);

  return (
    <div className="flex h-full flex-col" style={{ fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif" }}>
      <style>{LIST_STYLES}</style>

      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b px-4 py-3.5" style={{ borderColor: BORDER }}>
        <div className="flex items-center gap-2">
          <p className="text-[13px] font-extrabold tracking-tight" style={{ color: TEXT }}>Chats</p>
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums"
            style={{ background: "rgba(124,58,237,0.12)", color: "#a78bfa" }}
          >
            {localConvs.length}
          </span>
        </div>
      </div>

      {/* Search */}
      <div className="shrink-0 border-b px-4 py-3" style={{ borderColor: BORDER }}>
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2"
            width="13" height="13" viewBox="0 0 24 24" fill="none"
            stroke="rgba(232,228,240,0.3)" strokeWidth="2" strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations…"
            className="cl-input w-full rounded-xl border pl-9 pr-3 py-2.5 text-[12px] outline-none"
            style={{ background: "rgba(255,255,255,0.03)", borderColor: BORDER_STRONG, color: TEXT, fontFamily: "inherit" }}
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
        {filtered.length === 0 ? (
          search ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <span className="text-3xl">🔍</span>
              <p className="text-[13px] font-bold" style={{ color: TEXT }}>No matches for &ldquo;{search}&rdquo;</p>
            </div>
          ) : (
            <EmptyState />
          )
        ) : (
          filtered.map((conv, i) => (
            <ConversationRow
              key={conv.conversationId ?? conv.id}
              conv={conv}
              currentUserId={currentUserId}
              isActive={activeId === (conv.conversationId ?? conv.id)}
              onClick={() => handleOpen(conv)}
              index={i}
            />
          ))
        )}
      </div>
    </div>
  );
}