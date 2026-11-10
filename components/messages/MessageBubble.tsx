// components/messages/MessageBubble.tsx
"use client";
import { PpvBubble } from "./PpvBubble";

// ─── Theme (matches ChatWindow) ──────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const BORDER = "rgba(124,58,237,0.10)";
const BORDER_STRONG = "rgba(124,58,237,0.20)";
const TEXT = "#e8e4f0";

const BUBBLE_STYLES = `
  @keyframes cwMsgIn {
    from { opacity: 0; transform: translateY(8px) scale(0.96); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }
  .mb-media {
    transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .mb-media:hover img,
  .mb-media:hover video {
    transform: scale(1.03);
  }
`;

// ─── Types ────────────────────────────────────────────────────────────────────
interface Message {
  id: string;
  fromUserId: string;
  toUserId: string;
  content: string | null;
  mediaType?: string | null;
  mediaUrl?: string | null;
  thumbnailUrl?: string | null;
  previewUrl?: string | null;
  isPpv?: boolean;
  ppvPrice?: string | number | null;
  isRead: boolean;
  createdAt: string | Date;
  isUnlocked?: boolean;
}

interface OtherUser {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
}

interface MessageBubbleProps {
  msg: Message;
  isOwn: boolean;
  otherUser: OtherUser;
  onUnlocked: (id: string) => void;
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
  return GRADIENTS[id.split(" ").reduce((a, c) => a + c.charCodeAt(0), 0) % GRADIENTS.length];
}

// ─── Read-receipt icon (single check → double check) ─────────────────────────
function ReadReceipt({ isRead }: { isRead: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke={isRead ? V : "rgba(232,228,240,0.25)"}
      strokeWidth="2.5"
      strokeLinecap="round"
      style={{ transition: "stroke 0.3s ease" }}
    >
      {isRead ? (
        <>
          <path d="M2 12l5 5L20 4" />
          <path d="M9 12l5 5L20 4" />
        </>
      ) : (
        <path d="M2 12l5 5L20 4" />
      )}
    </svg>
  );
}

// ─── COMPONENT ────────────────────────────────────────────────────────────────
export function MessageBubble({ msg, isOwn, otherUser, onUnlocked }: MessageBubbleProps) {
  const isPpvLocked = msg.isPpv && !msg.isUnlocked && !isOwn;

  return (
    <div
      className={`flex items-end gap-2.5 ${isOwn ? "flex-row-reverse" : "flex-row"}`}
      style={{ animation: "cwMsgIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both" }}
    >
      <style>{BUBBLE_STYLES}</style>

      {/* Other user avatar (only on their messages) */}
      {!isOwn && (
        <div
          className="size-7 rounded-full overflow-hidden shrink-0 flex items-center justify-center font-bold text-white text-[10px]"
          style={{
            background: otherUser.avatarUrl ? "transparent" : avatarGrad(otherUser.id),
            border: "1.5px solid rgba(124,58,237,0.25)",
          }}
        >
          {otherUser.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={otherUser.avatarUrl} alt={otherUser.name} className="size-full object-cover" />
          ) : (
            otherUser.name.charAt(0).toUpperCase()
          )}
        </div>
      )}

      {/* Bubble column */}
      <div className={`max-w-[68%] flex flex-col gap-1 ${isOwn ? "items-end" : "items-start"}`}>
        {/* ── PPV locked → delegate to PpvBubble ── */}
        {isPpvLocked ? (
          <PpvBubble msg={msg} onUnlocked={onUnlocked} />
        ) : msg.mediaUrl ? (
          /* ── Media message (unlocked or own PPV) ── */
          <div className="mb-media rounded-2xl overflow-hidden border" style={{ borderColor: BORDER_STRONG, maxWidth: 280 }}>
            {msg.mediaType === "video" ? (
              <video
                src={msg.mediaUrl}
                controls
                className="w-full max-h-72 object-cover"
                controlsList="nodownload"
                onContextMenu={(e) => e.preventDefault()}
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={msg.mediaUrl}
                alt={msg.content ?? "Media"}
                className="w-full max-h-72 object-cover"
                onContextMenu={(e) => e.preventDefault()}
              />
            )}
            {msg.content && (
              <p
                className="px-3 py-2 text-[12px] leading-relaxed"
                style={{
                  color: TEXT,
                  background: isOwn ? "rgba(124,58,237,0.18)" : "rgba(255,255,255,0.04)",
                }}
              >
                {msg.content}
              </p>
            )}
            {/* Own PPV label (creator sees what they sent) */}
            {msg.isPpv && isOwn && msg.ppvPrice && (
              <div
                className="flex items-center gap-1.5 px-3 py-1.5 border-t"
                style={{ borderColor: "rgba(255,255,255,0.08)", background: "rgba(239,57,118,0.08)" }}
              >
                <span className="text-[10px]">💰</span>
                <span className="text-[10px] font-bold" style={{ color: P }}>
                  PPV · ${(typeof msg.ppvPrice === "string" ? parseFloat(msg.ppvPrice) : msg.ppvPrice).toFixed(2)}
                </span>
              </div>
            )}
          </div>
        ) : (
          /* ── Text message ── */
          <div
            className="px-4 py-2.5"
            style={
              isOwn
                ? {
                    background: GRAD,
                    borderRadius: "18px 18px 6px 18px",
                    boxShadow: "0 4px 14px rgba(124,58,237,0.22)",
                  }
                : {
                    background: "rgba(255,255,255,0.05)",
                    border: `1px solid ${BORDER}`,
                    borderRadius: "18px 18px 18px 6px",
                  }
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

        {/* ── Timestamp + read receipt ── */}
        <div className={`flex items-center gap-1.5 ${isOwn ? "flex-row-reverse" : ""}`}>
          <span className="text-[9px] tabular-nums" style={{ color: "rgba(232,228,240,0.25)" }}>
            {timeLabel(msg.createdAt)}
          </span>
          {isOwn && <ReadReceipt isRead={Boolean(msg.isRead)} />}
        </div>
      </div>
    </div>
  );
}