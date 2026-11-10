"use client";
import Image from "next/image";
// components/agency/AgencyMessageInterface.tsx
import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { PPVMessageInput } from "@/components/messages/PPVMessageInput";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V      = "#7c3aed";
const P      = "#ef3976";
const GRAD   = `linear-gradient(135deg, ${V}, ${P})`;
const CARD   = "#1a1635";
const SURF   = "#13112b";
const BORDER = "rgba(124,58,237,0.18)";
const TEXT   = "#f0eaff";
const MUTED  = "rgba(240,234,255,0.45)";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function timeLabel(raw: string | null | undefined): string {
  if (!raw) return "";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

function dayLabel(raw: string | null | undefined): string {
  if (!raw) return "";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return "";
  const today     = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString())     return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

interface Message {
  id:         string;
  content:    string | null;
  mediaUrl?:  string | null;
  mediaType?: string | null;
  isPpv?:     boolean;
  ppvPrice?:  string | number | null;
  createdAt:  string | null;
  fromUserId?: string;
  from_user_id?: string;
  toUserId?:   string;
  to_user_id?: string;
}

function getFromId(msg: Message): string {
  return msg.fromUserId ?? msg.from_user_id ?? "";
}

function getCreatedAt(msg: Message): string {
  return (msg.createdAt ?? (msg as any).created_at) || "";
}

function sortAsc(list: Message[]): Message[] {
  return [...list].sort((a, b) => {
    const aT = new Date(getCreatedAt(a)).getTime();
    const bT = new Date(getCreatedAt(b)).getTime();
    if (isNaN(aT)) return -1;
    if (isNaN(bT)) return 1;
    return aT - bT;
  });
}

/** Union-merge by id so polling never wipes older loaded pages */
function mergeMessages(prev: Message[], incoming: Message[]): Message[] {
  const map = new Map<string, Message>();
  for (const m of prev) map.set(m.id, m);
  for (const m of incoming) map.set(m.id, m);
  return sortAsc([...map.values()]);
}

// ─── Message Bubble ───────────────────────────────────────────────────────────
function Bubble({ msg, isOwn, senderInitial }: {
  msg: Message; isOwn: boolean; senderInitial: string;
}) {
  const createdAt = getCreatedAt(msg);
  return (
    <div className={`flex items-end gap-2.5 animate-fade-in ${isOwn ? "flex-row-reverse" : "flex-row"}`}>
      {!isOwn && (
        <div className="size-7 rounded-full shrink-0 flex items-center justify-center text-[11px] font-black text-white mb-1"
          style={{ background: GRAD }}>
          {senderInitial}
        </div>
      )}
      <div className={`max-w-[72%] flex flex-col gap-1 ${isOwn ? "items-end" : "items-start"}`}>
        {msg.mediaUrl && (
          <div className="rounded-3xl overflow-hidden max-w-60 shadow-lg shadow-black/20">
            {msg.mediaType === "image" ? (
              <Image src={msg.mediaUrl} alt="Media" width={240} height={240} className="w-full h-auto rounded-3xl" />
            ) : (
              <video src={msg.mediaUrl} controls className="w-full rounded-3xl"
                controlsList="nodownload" onContextMenu={(e) => e.preventDefault()} />
            )}
            {msg.isPpv && (
                <div className="border-t border-white/10 bg-pink-500/10 px-3 py-1.5 text-[10px] font-bold text-pink-300">
                  PPV · ${Number(msg.ppvPrice ?? 0).toFixed(2)}
                </div>
            )}
          </div>
        )}
        {msg.content && (
          <div className="rounded-[18px] px-4 py-2.5 shadow-sm"
            style={isOwn
              ? { background: GRAD, color: "#fff", borderBottomRightRadius: 6, boxShadow: "0 2px 12px rgba(124,58,237,0.25)" }
              : { background: "rgba(255,255,255,0.07)", color: TEXT, borderBottomLeftRadius: 6, backdropFilter: "blur(8px)" }
            }>
            <p className="text-[13px] leading-relaxed whitespace-pre-wrap wrap-break-words">{msg.content}</p>
          </div>
        )}
        <p className="text-[10px] px-1" style={{ color: "rgba(240,234,255,0.25)" }}>
          {timeLabel(createdAt)}
        </p>
      </div>
    </div>
  );
}

// ─── Date Divider ─────────────────────────────────────────────────────────────
function DateDivider({ date }: { date: string | null | undefined }) {
  const label = dayLabel(date);
  if (!label) return null;
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="flex-1 h-px" style={{ background: "rgba(124,58,237,0.08)" }} />
      <span className="text-[10px] font-bold px-3 py-1 rounded-full"
        style={{ color: MUTED, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(124,58,237,0.1)" }}>
        {label}
      </span>
      <div className="flex-1 h-px" style={{ background: "rgba(124,58,237,0.08)" }} />
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
interface Props {
  creatorUserId:    string;
  subscriberUserId: string;
  subscriberName:   string;
}

export function AgencyMessageInterface({ creatorUserId, subscriberUserId, subscriberName }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input,    setInput]    = useState("");
  const [sending,  setSending]  = useState(false);
  const [loading,  setLoading]  = useState(true);
  const [isPpvComposerOpen, setPpvComposerOpen] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  // AI / typing
  const [aiMode,     setAiMode]     = useState<"manual" | "auto">("manual");

  // Pagination / scroll
  const [hasMore,      setHasMore]      = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef      = useRef(true);
  const hasInitialScrolled   = useRef(false);
  const cursorRef            = useRef<string | null>(null);
  const scrollRestoreRef     = useRef<{ prevTop: number; prevHeight: number } | null>(null);
  const inputRef             = useRef<HTMLInputElement>(null);
  const pollRef              = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── History fetching (paginated) ──
  const historyUrl = useCallback((before?: string) => {
    const base = `/api/agency/messages/history?creatorUserId=${creatorUserId}&subscriberUserId=${subscriberUserId}&limit=40`;
    return before ? `${base}&before=${encodeURIComponent(before)}` : base;
  }, [creatorUserId, subscriberUserId]);

  const fetchPage = useCallback(async (before?: string) => {
    try {
      const res = await fetch(historyUrl(before));
      if (!res.ok) return null;
      return await res.json();
    } catch { return null; }
  }, [historyUrl]);

  /** Polling: merge only the newest page, never wipe older loaded pages */
  const refreshLatest = useCallback(async () => {
    const data = await fetchPage();
    if (data) setMessages((prev) => mergeMessages(prev, data.messages ?? []));
    setLoading(false);
  }, [fetchPage]);

  // Load AI mode from server on mount
  useEffect(() => {
    const loadAiMode = async () => {
      try {
        const res = await fetch(`/api/agency/messages/ai/toggle?creatorUserId=${creatorUserId}`);
        if (res.ok) {
          const data = await res.json();
          setAiMode(data.mode || "manual");
        }
      } catch (err) {
        console.error("Failed to load AI mode:", err);
      }
    };
    loadAiMode();
  }, [creatorUserId]);

  // Initial load + polling (resets on conversation change)
  useEffect(() => {
    let cancelled = false;
    setMessages([]);
    setLoading(true);
    setHasMore(false);
    setShowScrollBtn(false);
    cursorRef.current = null;
    hasInitialScrolled.current = false;
    isNearBottomRef.current = true;

    (async () => {
      const data = await fetchPage();
      if (cancelled) return;
      if (data) {
        const list = sortAsc(data.messages ?? []);
        setMessages(list);
        setHasMore(!!data.hasMore);
        cursorRef.current = list.length ? getCreatedAt(list[0]) : null;
      }
      setLoading(false);
    })();

    pollRef.current = setInterval(refreshLatest, 4000);
    return () => {
      cancelled = true;
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [creatorUserId, subscriberUserId, fetchPage, refreshLatest]);

  // ── Scroll management ──
  const scrollToBottom = useCallback((smooth = true) => {
    const c = messagesContainerRef.current;
    if (!c) return;
    c.scrollTo({ top: c.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  const handleScroll = useCallback(() => {
    const c = messagesContainerRef.current;
    if (!c) return;
    const { scrollTop, scrollHeight, clientHeight } = c;
    const dist = scrollHeight - scrollTop - clientHeight;
    isNearBottomRef.current = dist < 120;
    setShowScrollBtn(dist >= 120 && scrollHeight > clientHeight + 100);
  }, []);

  // Auto-scroll: initial load always; afterwards only if user is near bottom
  useEffect(() => {
    if (loading) return;
    if (!hasInitialScrolled.current) {
      scrollToBottom(false);
      hasInitialScrolled.current = true;
    } else if (isNearBottomRef.current && !scrollRestoreRef.current) {
      scrollToBottom(true);
    }
  }, [messages, loading, scrollToBottom]);

  // Keep scroll position stable after prepending older messages
  useLayoutEffect(() => {
    const c = messagesContainerRef.current;
    const restore = scrollRestoreRef.current;
    if (c && restore) {
      c.scrollTop = restore.prevTop + (c.scrollHeight - restore.prevHeight);
      scrollRestoreRef.current = null;
    }
  }, [messages]);

  // ── Load previous page ──
  async function loadOlder() {
    const cursor = cursorRef.current;
    if (!cursor || loadingOlder) return;

    const c          = messagesContainerRef.current;
    const prevTop    = c?.scrollTop ?? 0;
    const prevHeight = c?.scrollHeight ?? 0;

    setLoadingOlder(true);
    const data = await fetchPage(cursor);
    if (data) {
      const incoming: Message[] = data.messages ?? [];
      if (incoming.length) {
        scrollRestoreRef.current = { prevTop, prevHeight };
        setMessages((prev) => {
          const ids  = new Set(prev.map((m) => m.id));
          const older = incoming.filter((m) => !ids.has(m.id));
          return sortAsc([...older, ...prev]);
        });
        cursorRef.current = getCreatedAt(sortAsc(incoming)[0]);
      }
      setHasMore(!!data.hasMore);
    }
    setLoadingOlder(false);
  }

  // ── Send ─
  async function sendMessage(
    content: string,
    options?: {
      isPpv?: boolean;
      ppvPrice?: number;
      mediaUrl?: string;
      mediaType?: string;
      thumbnailUrl?: string;
    }
  ) {
    if ((!content.trim() && !options?.mediaUrl) || sending) return;
    setSending(true);
    setSendError(null);

    const optimistic: Message = {
      id:         `opt-${Date.now()}`,
      content:    content || null,
      fromUserId: creatorUserId,
      toUserId:   subscriberUserId,
      mediaUrl:   options?.mediaUrl,
      mediaType:  options?.mediaType,
      isPpv:      options?.isPpv,
      ppvPrice:   options?.ppvPrice,
      createdAt:  new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const res = await fetch("/api/agency/messages/send", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          creatorUserId,
          toUserId: subscriberUserId,
          content,
          isPpv:     options?.isPpv,
          ppvPrice:  options?.ppvPrice,
          mediaUrl:  options?.mediaUrl,
          mediaType: options?.mediaType,
          thumbnailUrl: options?.thumbnailUrl,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Message could not be sent. Please try again.");
      }
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      await refreshLatest();
    } catch (error) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      throw error;
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  async function handleSend(e?: React.FormEvent) {
    e?.preventDefault();
    if (!input.trim()) return;
    const text = input;
    setInput("");
    try {
      await sendMessage(text);
    } catch (error) {
      setInput(text);
      setSendError(error instanceof Error ? error.message : "Message could not be sent. Please try again.");
    }
  }

  async function handleSendPpv(ppv: {
    content: string;
    mediaType: "image" | "video";
    mediaUrl: string;
    thumbnailUrl: string;
    isPpv: true;
    ppvPrice: number;
  }) {
    await sendMessage(ppv.content, ppv);
    setPpvComposerOpen(false);
  }

  async function toggleAiMode() {
    const newMode = aiMode === "manual" ? "auto" : "manual";
    try {
      const res = await fetch("/api/agency/messages/ai/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creatorUserId, mode: newMode }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiMode(data.mode || newMode);
      }
    } catch {}
  }

  // Cleanup
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // ── Group by day ──
  const grouped: { date: string; msgs: Message[] }[] = [];
  for (const msg of messages) {
    const created = getCreatedAt(msg);
    const d       = created ? new Date(created) : null;
    const day     = d && !isNaN(d.getTime()) ? d.toDateString() : "Unknown";
    const last    = grouped[grouped.length - 1];
    if (!last || last.date !== day) grouped.push({ date: day, msgs: [msg] });
    else last.msgs.push(msg);
  }

  const initial = subscriberName.charAt(0).toUpperCase();

  return (
    <div className="relative h-full min-h-0 flex flex-col rounded-4xl border overflow-hidden"
      style={{ background: CARD, borderColor: BORDER, fontFamily: "'Be Vietnam Pro', sans-serif" }}>

      {/* ── Header ── */}
      <div className="flex items-center gap-3 px-5 py-3.5 border-b shrink-0"
        style={{ borderColor: BORDER, background: SURF }}>
        <div className="relative shrink-0">
          <div className="size-10 rounded-full flex items-center justify-center text-[15px] font-black text-white"
            style={{ background: GRAD }}>
            {initial}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 bg-green-400"
            style={{ borderColor: SURF }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-black truncate" style={{ color: TEXT }}>{subscriberName}</p>
          <p className="text-[10px] flex items-center gap-1" style={{ color: MUTED }}>
            <span className="size-1.5 rounded-full bg-green-400 inline-block" />
            Subscriber · Messaging as creator
          </p>
        </div>
        {/* AI toggle */}
        <div className="flex items-center gap-2 rounded-full px-3 py-1.5 transition-all cursor-pointer select-none"
          onClick={toggleAiMode}
          style={{
            background: aiMode === "auto" ? "rgba(124,58,237,0.15)" : "rgba(255,255,255,0.04)",
            border: `1px solid ${aiMode === "auto" ? "rgba(124,58,237,0.4)" : BORDER}`,
          }}>
          <span className="text-[10px] font-bold" style={{ color: aiMode === "auto" ? V : MUTED }}>AI</span>
          <div className="relative h-5 w-9 rounded-full transition-all"
            style={{ background: aiMode === "auto" ? GRAD : "rgba(255,255,255,0.14)" }}>
            <span className="absolute top-0.5 size-4 rounded-full bg-white transition-all shadow-sm"
              style={{ left: aiMode === "auto" ? 18 : 2 }} />
          </div>
        </div>
        <div className="flex items-center gap-1.5 rounded-full px-2.5 py-1"
          style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.25)" }}>
          <span className="size-1.5 rounded-full bg-green-400 animate-pulse" />
          <span className="text-[10px] font-bold text-green-400">Live</span>
        </div>
      </div>

      {/* ── Messages (the ONLY scrollable area) ── */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto px-5 py-4 flex flex-col gap-3"
      >
        {loading ? (
          <div className="flex flex-col gap-4 animate-pulse">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? "justify-start" : "justify-end"}`}>
                <div className="rounded-[18px] h-11 w-44" style={{ background: "rgba(124,58,237,0.08)" }} />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <div className="size-20 rounded-3xl flex items-center justify-center text-4xl"
              style={{ background: "rgba(124,58,237,0.08)", border: `1px solid ${BORDER}` }}>
              💬
            </div>
            <div>
              <p className="text-[15px] font-black" style={{ color: TEXT }}>No messages yet</p>
              <p className="text-[12px] mt-1" style={{ color: MUTED }}>Start the conversation as this creator</p>
            </div>
          </div>
        ) : (
          <>
            {/* Load previous button */}
            {hasMore && (
              <div className="flex justify-center py-1">
                <button
                  onClick={loadOlder}
                  disabled={loadingOlder}
                  className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-all hover:scale-[1.03]"
                  style={{
                    background: "rgba(124,58,237,0.12)",
                    color: V,
                    border: "1px solid rgba(124,58,237,0.3)",
                    cursor: loadingOlder ? "wait" : "pointer",
                  }}
                >
                  {loadingOlder ? (
                    <svg className="animate-spin size-3" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <path d="M12 19V5M5 12l7-7 7 7" />
                    </svg>
                  )}
                  {loadingOlder ? "Loading…" : "Load previous messages"}
                </button>
              </div>
            )}

            {grouped.map(({ date, msgs }) => (
              <div key={date} className="flex flex-col gap-2.5">
                <DateDivider date={getCreatedAt(msgs[0])} />
                {msgs.map((msg) => {
                  const fromId = getFromId(msg);
                  const isOwn  = fromId === creatorUserId || fromId === "";
                  return <Bubble key={msg.id} msg={msg} isOwn={isOwn} senderInitial={initial} />;
                })}
              </div>
            ))}

          </>
        )}
      </div>

      {/* ── Floating scroll-to-latest button ── */}
      <div className="relative shrink-0" style={{ height: 0 }}>
        {showScrollBtn && (
          <button
            onClick={() => scrollToBottom(true)}
            aria-label="Scroll to latest messages"
            className="absolute -top-14 right-5 z-10 size-10 rounded-full flex items-center justify-center transition-all hover:scale-110"
            style={{ background: GRAD, boxShadow: "0 4px 16px rgba(124,58,237,0.35)" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 5v14M19 12l-7 7-7-7" />
            </svg>
          </button>
        )}
      </div>

      {/* ── Input ── */}
      <div className="shrink-0 border-t px-5 py-3.5"
        style={{ borderColor: BORDER, background: SURF }}>
        {isPpvComposerOpen && (
          <div className="mb-3 overflow-hidden rounded-xl border border-white/10 shadow-2xl"
            style={{ background: CARD }}>
            <PPVMessageInput
              onSend={handleSendPpv}
              onCancel={() => setPpvComposerOpen(false)}
            />
          </div>
        )}
        {sendError && (
          <p role="alert" className="mb-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            {sendError}
          </p>
        )}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSendError(null);
              setPpvComposerOpen((open) => !open);
            }}
            disabled={sending}
            title="Send paid PPV"
            aria-label="Send paid PPV"
            className="shrink-0 rounded-xl border px-3 py-2.5 text-[10px] font-black text-white transition-colors hover:bg-white/10 disabled:opacity-50"
            style={{ borderColor: BORDER, background: "rgba(124,58,237,0.12)" }}
          >
            PPV
          </button>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
            }}
            placeholder={`Message as ${subscriberName.split(" ")[0]}…`}
            disabled={sending}
            className="flex-1 bg-transparent outline-none text-[13px] placeholder:opacity-40"
            style={{ color: TEXT, fontFamily: "inherit" }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-[12px] font-black text-white transition-all shrink-0"
            style={{
              background: input.trim() && !sending ? GRAD : "rgba(124,58,237,0.12)",
              color:      input.trim() && !sending ? "#fff" : MUTED,
              cursor:     !input.trim() || sending ? "not-allowed" : "pointer",
              boxShadow:  input.trim() && !sending ? "0 2px 12px rgba(124,58,237,0.3)" : "none",
            }}
          >
            {sending ? (
              <svg className="animate-spin size-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="4" />
                <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            ) : (
              <>
                Send
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </>
            )}
          </button>
        </div>
      </div>

      <style jsx global>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in { animation: fade-in 0.3s ease-out; }
      `}</style>
    </div>
  );
}