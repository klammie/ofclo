"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { invalidateCounts } from "@/lib/hooks/useAppCounts";
import Link from "next/link";
import type { CreatorDmAccess } from "@/lib/messages/dm-access";
import { PpvBubble } from "./PpvBubble";
import { PpvMessageActions } from "./PpvMessageActions";
import { PPVMessageInput } from "./PPVMessageInput";
import Image from "next/image";
import { GiftSentAnimation, type GiftAnimationInfo } from "@/components/feed/GiftComponents";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const SURF = "#0c0c18";
const BORDER = "rgba(124,58,237,0.10)";
const BORDER_STRONG = "rgba(124,58,237,0.20)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

const CHAT_STYLES = `
  @keyframes cwFadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes cwMsgIn {
    from { opacity: 0; transform: translateY(8px) scale(0.96); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes cwDot {
    0%, 80%, 100% { transform: translateY(0); opacity: 0.45; }
    40%           { transform: translateY(-4px); opacity: 1; }
  }
  @keyframes cwPulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.4; }
  }
  @keyframes cwShimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes cwFloat {
    0%, 100% { transform: translateY(0); }
    50%      { transform: translateY(-6px); }
  }

  .cw-input {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .cw-input:focus {
    border-color: rgba(124,58,237,0.45) !important;
    box-shadow: 0 0 0 3px rgba(124,58,237,0.08);
    background: rgba(255,255,255,0.05) !important;
  }
  .cw-input::placeholder { color: rgba(232,228,240,0.28); }

  .cw-btn {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .cw-btn:hover { transform: translateY(-1px); }
  .cw-btn:active { transform: translateY(0) scale(0.92); }

  .cw-send-primary {
    position: relative;
    overflow: hidden;
  }
  .cw-send-primary::after {
    content: '';
    position: absolute;
    top: 0; left: -100%;
    width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent);
  }
  .cw-send-primary:hover::after { animation: cwShimmer 0.8s ease forwards; }
  .cw-send-primary:hover { box-shadow: 0 8px 22px rgba(124,58,237,0.4) !important; }

  .cw-media img, .cw-media video {
    transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .cw-media:hover img, .cw-media:hover video { transform: scale(1.03); }
`;

// ─── Types ────────────────────────────────────────────────────────────────────
interface Message {
  id: string;
  fromUserId: string;
  toUserId: string;
  content: string | null;
  mediaType?: string | null;
  mediaUrl?: string | null;
  isPpv?: boolean;
  ppvPrice?: string | number | null;
  isRead: boolean;
  createdAt: string | Date;
  isUnlocked?: boolean;
  isLiked?: boolean;
   thumbnailUrl?: string | null;
  previewUrl?: string | null;
  ppvGift?: { name: string; icon: string; rarity: string } | null;
}
interface OtherUser {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function toUTC(date: string | Date | null | undefined): Date | null {
  if (!date) return null;
  if (date instanceof Date) return date;
  const str = date.trim().replace(" ", "T");
  const withZ = str.endsWith("Z") || str.includes("+") ? str : `${str}Z`;
  const d = new Date(withZ);
  return isNaN(d.getTime()) ? null : d;
}

/** Realistic human typing delay (3s – 45s) */
function calculateTypingDelay(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  const chars = text.length;
  const thinkingTime = 1500 + Math.random() * 3000;
  const typingTime   = words * (100 + Math.random() * 80);
  const pauseTime    = Math.min(chars * 1.5, 2000);
  const total = thinkingTime + typingTime + pauseTime;
  return Math.min(Math.max(total, 3000), 45000);
}

function timeLabel(date: string | Date | null | undefined): string {
  const d = toUTC(date);
  if (!d) return "";
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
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

// ─── Message bubble ───────────────────────────────────────────────────────────
function MessageBubble({ msg, isOwn, otherUser, onUnlocked, onGiftSent }: {
  msg: Message;
  isOwn: boolean;
  otherUser: OtherUser;
  onUnlocked: (id: string, mediaUrl?: string | null) => void;
  onGiftSent: (id: string, gift: NonNullable<Message["ppvGift"]>) => void;
}) {
  const isPpvLocked = msg.isPpv && !msg.isUnlocked && !isOwn;
  const [giftAnimation, setGiftAnimation] = useState<(GiftAnimationInfo & { id: number }) | null>(null);
  const giftAnimationSequence = useRef(0);
  const giftAnimationTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (giftAnimationTimeout.current) clearTimeout(giftAnimationTimeout.current);
  }, []);

  const handlePpvGiftSent = (gift: NonNullable<Message["ppvGift"]>) => {
    onGiftSent(msg.id, gift);
    const rarity: GiftAnimationInfo["rarity"] =
      gift.rarity === "rare" || gift.rarity === "epic" || gift.rarity === "legendary"
        ? gift.rarity
        : "common";
    const id = ++giftAnimationSequence.current;
    setGiftAnimation({ icon: gift.icon, rarity, id });
    if (giftAnimationTimeout.current) clearTimeout(giftAnimationTimeout.current);
    giftAnimationTimeout.current = setTimeout(() => {
      setGiftAnimation((current) => current?.id === id ? null : current);
    }, 2200);
  };

  return (
    <div
      className={`relative flex items-end gap-2.5 ${isOwn ? "flex-row-reverse" : "flex-row"}`}
      style={{ animation: "cwMsgIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both" }}
    >
      {/* Other user avatar */}
      {!isOwn && (
        <div
          className="size-7 rounded-full overflow-hidden shrink-0 flex items-center justify-center font-bold text-white text-[10px]"
          style={{
            background: otherUser.avatarUrl ? "transparent" : avatarGrad(otherUser.id),
            border: "1.5px solid rgba(124,58,237,0.25)",
          }}
        >
          {otherUser.avatarUrl ? (
            <Image src={otherUser.avatarUrl} alt={otherUser.name} width={28} height={28} className="size-full object-cover" />
          ) : (
            otherUser.name.charAt(0).toUpperCase()
          )}
        </div>
      )}

      {/* Bubble */}
      <div className={`max-w-[70%] flex flex-col gap-1 ${isOwn ? "items-end" : "items-start"}`}>
        {/* PPV locked */}
        {isPpvLocked ? (
          <PpvBubble msg={msg} onUnlocked={onUnlocked} />
        ) : msg.mediaUrl ? (
          /* Media message */
          <div className="cw-media rounded-2xl overflow-hidden border" style={{ borderColor: BORDER_STRONG, maxWidth: 280 }}>
            {msg.mediaType === "video" ? (
              <video
                src={msg.mediaUrl}
                controls
                className="w-full max-h-72 object-cover"
                controlsList="nodownload"
                onContextMenu={(e) => e.preventDefault()}
              />
            ) : (
              <Image src={msg.mediaUrl} alt="Media" width={640} height={480} className="w-full max-h-72 object-cover" />
            )}
            {msg.content && (
              <p
                className="px-3 py-2 text-[12px] leading-relaxed"
                style={{ color: TEXT, background: isOwn ? "rgba(124,58,237,0.18)" : "rgba(255,255,255,0.04)" }}
              >
                {msg.content}
              </p>
            )}
          </div>
        ) : (
          /* Text message */
          <div
            className="px-4 py-2.5"
            style={isOwn
              ? { background: GRAD, borderRadius: "18px 18px 6px 18px", boxShadow: "0 4px 14px rgba(124,58,237,0.22)" }
              : { background: "rgba(255,255,255,0.05)", border: `1px solid ${BORDER}`, borderRadius: "18px 18px 18px 6px" }
            }
          >
            <p
              className="text-[13px] leading-relaxed whitespace-pre-wrap wrap-break-words"
              style={{ color: isOwn ? "#fff" : TEXT }}
            >
              {msg.content}
            </p>
          </div>
        )}
        {msg.isPpv && msg.isUnlocked && !isOwn && (
          <PpvMessageActions
            messageId={msg.id}
            recipientName={otherUser.name}
            isLiked={Boolean(msg.isLiked)}
            gift={msg.ppvGift ?? null}
            onGiftSent={handlePpvGiftSent}
          />
        )}
        {msg.isPpv && msg.ppvGift && isOwn && (
          <p className="mt-1 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-white/75">
            {msg.ppvGift.icon} {otherUser.name} sent you {msg.ppvGift.name}
          </p>
        )}
        {/* Timestamp + read receipt */}
        <div className={`flex items-center gap-1.5 ${isOwn ? "flex-row-reverse" : ""}`}>
          <span className="text-[9px] tabular-nums" style={{ color: "rgba(232,228,240,0.25)" }}>
            {timeLabel(msg.createdAt)}
          </span>
          {isOwn && (
            <svg
              width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke={msg.isRead ? V : "rgba(232,228,240,0.25)"}
              strokeWidth="2.5" strokeLinecap="round"
              style={{ transition: "stroke 0.3s ease" }}
            >
              {msg.isRead ? (
                <><path d="M2 12l5 5L20 4" /><path d="M9 12l5 5L20 4" /></>
              ) : (
                <path d="M2 12l5 5L20 4" />
              )}
            </svg>
          )}
        </div>
      </div>
      {giftAnimation && (
        <div className="absolute inset-0 z-30 pointer-events-none">
          <GiftSentAnimation key={giftAnimation.id} gift={giftAnimation} />
        </div>
      )}
    </div>
  );
}

// ─── Date divider ─────────────────────────────────────────────────────────────
function DateDivider({ date }: { date: string | Date | null | undefined }) {
  if (!date) return null;
  const d = toUTC(date);
  if (!d) return null;
  const today     = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  let label: string;
  if (d.toDateString() === today.toDateString())          label = "Today";
  else if (d.toDateString() === yesterday.toDateString()) label = "Yesterday";
  else label = d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

  return (
    <div className="flex items-center gap-3 py-2">
      <div className="flex-1 h-px" style={{ background: BORDER }} />
      <span className="text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(232,228,240,0.25)" }}>
        {label}
      </span>
      <div className="flex-1 h-px" style={{ background: BORDER }} />
    </div>
  );
}

// ─── Typing indicator ─────────────────────────────────────────────────────────
function TypingIndicator({ otherUser }: { otherUser: OtherUser }) {
  return (
    <div className="flex items-center gap-2.5" style={{ animation: "cwMsgIn 0.25s ease both" }}>
      <div
        className="size-7 rounded-full overflow-hidden shrink-0 flex items-center justify-center font-bold text-white text-[10px]"
        style={{
          background: otherUser.avatarUrl ? "transparent" : avatarGrad(otherUser.id),
          border: "1.5px solid rgba(124,58,237,0.25)",
        }}
      >
        {otherUser.avatarUrl ? (
          <Image src={otherUser.avatarUrl} alt={otherUser.name} width={28} height={28} className="size-full object-cover" />
        ) : (
          otherUser.name.charAt(0).toUpperCase()
        )}
      </div>
      <div
        className="flex items-center gap-1 px-4 py-3 rounded-[18px]"
        style={{ background: "rgba(255,255,255,0.05)", border: `1px solid ${BORDER}` }}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-1.5 rounded-full"
            style={{ background: MUTED, animation: `cwDot 1.2s infinite ${i * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
interface ChatWindowProps {
  otherUser: OtherUser;
  initialMessages: Message[];
  currentUserId: string;
  isCreator?: boolean;
  initialDmAccess?: CreatorDmAccess | null;
}

export function ChatWindow({
  otherUser,
  initialMessages,
  currentUserId,
  isCreator,
  initialDmAccess = null,
}: ChatWindowProps) {
  const sanitized = initialMessages.map((m) => ({
    ...m,
    createdAt: m.createdAt || new Date().toISOString(),
  }));

  const [messages,  setMessages]  = useState<Message[]>(sanitized);
  const [input,     setInput]     = useState("");
  const [isSending, setSending]   = useState(false);
  const [dmAccess,  setDmAccess]  = useState<CreatorDmAccess | null>(initialDmAccess);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendNotice, setSendNotice] = useState<string | null>(null);
  const [isPpvComposerOpen, setPpvComposerOpen] = useState(false);
  const [isTyping,  setIsTyping]  = useState(false);
  const bottomRef  = useRef<HTMLDivElement>(null);
  const inputRef   = useRef<HTMLTextAreaElement>(null);
  const pollRef    = useRef<ReturnType<typeof setInterval> | null>(null);
  const typingRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const processedMessageIds = useRef<Set<string>>(new Set());

  // Mark all messages from the other user as read when the chat opens
  useEffect(() => {
    fetch("/api/messages/read", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ fromUserId: otherUser.id }),
    })
      .then(() => invalidateCounts())
      .catch(() => {});
  }, [otherUser.id]);

  // Auto-scroll on new messages / typing
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Focus input on mount
  useEffect(() => { inputRef.current?.focus(); }, []);

  // Poll for new messages every 5 seconds
  useEffect(() => {
    const pollMessages = async () => {
      try {
        const res = await fetch(`/api/messages/history?userId=${otherUser.id}&limit=50`);
        if (res.ok) {
          const data = await res.json();
          const serverMessages = data.messages || [];
          if (serverMessages.length > 0) {
            setMessages((prev) => {
              const prevIds = new Set(prev.map((m) => m.id));
              const serverById = new Map<string, Message>(
                serverMessages.map((m: Message) => [m.id, m]),
              );
              const newMessages = serverMessages.filter((m: any) => !prevIds.has(m.id));
              const refreshed = prev.map((message) => {
                const latest = serverById.get(message.id);
                return latest
                  ? {
                      ...message,
                      isUnlocked: message.isUnlocked || latest.isUnlocked,
                      mediaUrl: latest.mediaUrl ?? message.mediaUrl,
                      ppvGift: latest.ppvGift ?? message.ppvGift,
                      isLiked: latest.isLiked ?? message.isLiked,
                    }
                  : message;
              });
              if (newMessages.length === 0) return refreshed;
              const otherUserMessages = newMessages.filter((m: any) => m.fromUserId === otherUser.id);
              if (otherUserMessages.length > 0) {
                const firstNewMessage = otherUserMessages[0];
                if (!processedMessageIds.current.has(firstNewMessage.id)) {
                  processedMessageIds.current.add(firstNewMessage.id);
                  const delay = calculateTypingDelay(firstNewMessage.content || "");
                  setIsTyping(true);
                  typingRef.current = setTimeout(() => setIsTyping(false), delay);
                }
              }
              const normalizedNew = newMessages.map((m: any) => ({
                id: m.id,
                fromUserId: m.fromUserId,
                toUserId: m.toUserId,
                content: m.content,
                mediaType: m.mediaType,
                mediaUrl: m.mediaUrl,
                isPpv: m.isPpv,
                ppvPrice: m.ppvPrice,
                isRead: m.isRead,
                createdAt: m.createdAt,
                isUnlocked: m.isUnlocked || false,
                isLiked: m.isLiked || false,
                thumbnailUrl: m.thumbnailUrl,
                previewUrl: m.previewUrl,
                ppvGift: m.ppvGift ?? null,
              }));
              return [...refreshed, ...normalizedNew].sort((a, b) => {
                const aTime = new Date(a.createdAt).getTime();
                const bTime = new Date(b.createdAt).getTime();
                return aTime - bTime;
              });
            });
          }
        }
      } catch (err) {
        console.error("Failed to poll messages:", err);
      }
    };
    pollMessages();
    pollRef.current = setInterval(pollMessages, 5000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (typingRef.current) clearTimeout(typingRef.current);
    };
  }, [otherUser.id]);

  // Group messages by date for dividers
  const grouped = messages.reduce<{ date: string; msgs: Message[] }[]>((acc, msg) => {
    const d   = msg.createdAt ? new Date(msg.createdAt) : null;
    const day = d && !isNaN(d.getTime()) ? d.toDateString() : "Unknown";
    const last = acc[acc.length - 1];
    if (!last || last.date !== day) acc.push({ date: day, msgs: [msg] });
    else last.msgs.push(msg);
    return acc;
  }, []);

  const handleUnlocked = useCallback((id: string, mediaUrl?: string | null) => {
    setMessages((prev) => prev.map((m) => (
      m.id === id ? { ...m, isUnlocked: true, mediaUrl: mediaUrl ?? m.mediaUrl } : m
    )));
  }, []);

  const handleGiftSent = useCallback((id: string, gift: NonNullable<Message["ppvGift"]>) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ppvGift: gift } : m)));
  }, []);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || isSending || dmAccess?.remaining === 0) return;
    setSending(true);
    setInput("");
    setSendError(null);
    setSendNotice(null);
    const optimistic: Message = {
      id:         `opt-${Date.now()}`,
      fromUserId: currentUserId,
      toUserId:   otherUser.id,
      content:    text,
      isRead:     false,
      createdAt:  new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    try {
      const res = await fetch("/api/messages/send", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ toUserId: otherUser.id, content: text }),
      });
      if (res.ok) {
        const { message, dmAccess: updatedAccess, xpAwarded } = await res.json();
        setMessages((prev) => prev.map((m) => (m.id === optimistic.id ? message : m)));
        setDmAccess(updatedAccess ?? null);
        if (xpAwarded > 0) setSendNotice(`+${xpAwarded} XP earned for messaging a creator.`);
        invalidateCounts();
      } else {
        const data = await res.json().catch(() => ({}));
        setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
        if (data.code === "DM_DAILY_LIMIT_REACHED") {
          setDmAccess(data.dmAccess ?? dmAccess);
        } else {
          setInput(text);
          setSendError(data.error ?? "Message could not be sent. Please try again.");
        }
      }
    } catch (error) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setInput(text);
      setSendError(error instanceof Error ? error.message : "Message could not be sent. Please try again.");
    } finally {
      setSending(false);
    }
  }, [input, isSending, dmAccess, currentUserId, otherUser.id]);

  const handleSendPpv = useCallback(async (ppv: {
    content: string;
    mediaType: "image" | "video";
    mediaUrl: string;
    thumbnailUrl: string;
    isPpv: true;
    ppvPrice: number;
  }) => {
    const response = await fetch("/api/messages/send-ppv", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...ppv, toUserId: otherUser.id }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to send PPV");

    const message = data.message as Message;
    setMessages((prev) => [...prev, {
      ...message,
      isUnlocked: true,
      isRead: false,
      createdAt: message.createdAt || new Date().toISOString(),
    }]);
    setPpvComposerOpen(false);
    invalidateCounts();
  }, [otherUser.id]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full" style={{ fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif" }}>
      <style>{CHAT_STYLES}</style>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 h-full text-center" style={{ animation: "cwFadeUp 0.5s ease both" }}>
            <div
              className="flex size-16 items-center justify-center rounded-2xl border text-3xl"
              style={{ background: "rgba(124,58,237,0.07)", borderColor: BORDER, animation: "cwFloat 4s ease-in-out infinite" }}
            >
              👋
            </div>
            <div>
              <p className="text-[14px] font-bold tracking-tight" style={{ color: TEXT }}>
                Say hello to {otherUser.name}
              </p>
              <p className="mt-1 text-[12px]" style={{ color: MUTED }}>Start the conversation!</p>
            </div>
          </div>
        ) : (
          grouped.map(({ date, msgs }) => (
            <div key={date} className="flex flex-col gap-2.5">
              <DateDivider date={msgs[0].createdAt} />
              {msgs.map((msg) => {
                const isOwn = msg.fromUserId
                  ? msg.fromUserId === currentUserId
                  : msg.toUserId === otherUser.id;
                return (
                  <MessageBubble
                    key={msg.id}
                    msg={{ ...msg, createdAt: msg.createdAt || new Date().toISOString() }}
                    isOwn={isOwn}
                    otherUser={otherUser}
                    onUnlocked={handleUnlocked}
                    onGiftSent={handleGiftSent}
                  />
                );
              })}
            </div>
          ))
        )}
        {isTyping && <TypingIndicator otherUser={otherUser} />}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="shrink-0 px-4 py-3 border-t" style={{ borderColor: BORDER, background: SURF }}>
        {isCreator && isPpvComposerOpen && (
          <div className="mb-3">
            <PPVMessageInput
              onSend={handleSendPpv}
              onCancel={() => setPpvComposerOpen(false)}
            />
          </div>
        )}
        {dmAccess?.remaining === 0 && (
          <div
            role="alert"
            className="mb-3 rounded-xl border px-3 py-2.5 text-[11px] leading-relaxed"
            style={{
              background: "rgba(239,57,118,0.08)",
              borderColor: "rgba(239,57,118,0.28)",
              color: TEXT,
            }}
          >
            {dmAccess.limit === 0
              ? "Only subscribers and VIP Pass members can message legendary creators. "
              : `You've reached today's ${dmAccess.limit}-message limit for ${dmAccess.rarity} creators. `}
            <Link href={`/${otherUser.username}`} className="font-bold underline" style={{ color: "#c4b5fd" }}>
              Subscribe to {otherUser.name}
            </Link>
            {" "}or get the{" "}
            <Link href="/dashboard/user/fan-pass" className="font-bold underline" style={{ color: "#c4b5fd" }}>
              VIP Pass
            </Link>
            {" "}for unlimited messaging.
          </div>
        )}
        {sendError && (
          <p role="alert" className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-200">
            {sendError}
          </p>
        )}
        {sendNotice && (
          <p role="status" className="mb-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
            {sendNotice}
          </p>
        )}
        <div className="flex items-end gap-3">
          {/* Attachment button */}
          <button
            onClick={() => {
              if (isCreator) setPpvComposerOpen((open) => !open);
            }}
            className="cw-btn size-9 rounded-xl flex items-center justify-center shrink-0 mb-0.5"
            style={{
              background: "rgba(124,58,237,0.08)",
              border: `1px solid ${BORDER}`,
              color: MUTED,
              cursor: "pointer",
            }}
            title={isCreator ? "Send paid PPV" : "Attach media"}
          >
            {isCreator ? (
              <span className="text-[10px] font-bold text-white">PPV</span>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
              </svg>
            )}
          </button>

          {/* Text input */}
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              disabled={dmAccess?.remaining === 0}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
              }}
              onKeyDown={handleKeyDown}
              placeholder={dmAccess?.remaining === 0 ? "Subscribe or get the VIP Pass to continue" : `Message ${otherUser.name}…`}
              rows={1}
              maxLength={2000}
              className="cw-input w-full rounded-2xl border px-4 py-2.5 text-[13px] outline-none resize-none leading-snug"
              style={{
                background:  "rgba(255,255,255,0.04)",
                borderColor: input ? "rgba(124,58,237,0.4)" : BORDER_STRONG,
                color:       TEXT,
                fontFamily:  "inherit",
                maxHeight:   120,
              }}
            />
          </div>

          {/* Send button */}
          <button
            onClick={handleSend}
            disabled={!input.trim() || isSending || dmAccess?.remaining === 0}
            className="cw-btn cw-send-primary size-9 rounded-xl flex items-center justify-center shrink-0 mb-0.5"
            style={{
              background: input.trim() ? GRAD : "rgba(124,58,237,0.12)",
              boxShadow:  input.trim() ? "0 4px 12px rgba(124,58,237,0.35)" : "none",
              border:     "none",
              cursor:     input.trim() && !isSending ? "pointer" : "not-allowed",
              opacity:    isSending ? 0.6 : 1,
            }}
            title="Send message (Enter)"
          >
            {isSending ? (
              <svg className="animate-spin size-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="4" />
                <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            ) : (
              <svg
                width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke={input.trim() ? "#fff" : MUTED} strokeWidth="2.5" strokeLinecap="round"
              >
                <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            )}
          </button>
        </div>

        {/* Hint */}
        <p className="text-[9px] mt-1.5 pl-12" style={{ color: "rgba(232,228,240,0.2)" }}>
          Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}