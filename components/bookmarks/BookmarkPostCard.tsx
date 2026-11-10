"use client";
// components/bookmarks/BookmarkPostCard.tsx
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const CARD = "#121222";
const SURF = "#0c0c18";
const BORDER = "rgba(124,58,237,0.10)";
const BORDER_STRONG = "rgba(124,58,237,0.20)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

// ─── Styles ───────────────────────────────────────────────────────────────────
const CARD_STYLES = `
  @keyframes bmFadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes bmFadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes bmToolbarIn {
    from { opacity: 0; transform: translateY(-8px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  .bm-card {
    transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .bm-card:hover {
    transform: translateY(-4px);
    border-color: rgba(124,58,237,0.28) !important;
    box-shadow: 0 20px 48px rgba(0,0,0,0.32);
  }
  .bm-card:hover .bm-media-inner {
    transform: scale(1.04);
  }
  .bm-media-inner {
    transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .bm-remove {
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .bm-remove:hover {
    transform: scale(1.1);
    background: rgba(124,58,237,0.35) !important;
  }
  .bm-remove:active {
    transform: scale(0.9);
  }

  .bm-viewer-btn {
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .bm-viewer-btn:hover {
    transform: scale(1.1);
    background: rgba(255,255,255,0.2) !important;
  }
  .bm-viewer-btn:active {
    transform: scale(0.9);
  }
`;

// ─── Helpers ──────────────────────────────────────────────────────────────────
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
function fmt(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}
function formatDate(d: string | Date): string {
  const date = new Date(d);
  if (isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7)  return `${days}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ─── Fullscreen media viewer ──────────────────────────────────────────────────
function FullscreenMediaViewer({ post, onClose }: { post: any; onClose: () => void }) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const isVideo = post.mediaType === "video";
  const creatorName = post.creator?.name ?? "Creator";
  const creatorAvatar = post.creator?.avatarUrl ?? post.creator?.image ?? null;

  const viewer = (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.96)", animation: "bmFadeIn 0.25s ease both" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Top toolbar */}
      <div
        className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 py-3.5 sm:px-5"
        style={{
          background: "linear-gradient(to bottom, rgba(0,0,0,0.7), transparent)",
          animation: "bmToolbarIn 0.3s ease 0.1s both",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Creator chip */}
        <div className="flex items-center gap-2.5">
          <div
            className="size-8 flex-shrink-0 overflow-hidden rounded-full flex items-center justify-center text-[11px] font-bold text-white"
            style={{
              background: creatorAvatar ? "transparent" : placeholderGrad(post.id),
              border: "1.5px solid rgba(255,255,255,0.25)",
            }}
          >
            {creatorAvatar ? (
              <img src={creatorAvatar} className="size-full object-cover" alt="" />
            ) : (
              creatorName.charAt(0).toUpperCase()
            )}
          </div>
          <span className="text-[13px] font-bold text-white">{creatorName}</span>
        </div>

        {/* Close */}
        <button
          onClick={onClose}
          className="bm-viewer-btn size-9 rounded-full flex items-center justify-center"
          style={{
            background: "rgba(255,255,255,0.1)",
            color: "#fff",
            backdropFilter: "blur(4px)",
            border: "none",
            cursor: "pointer",
          }}
          title="Close (Esc)"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Media — full, uncropped */}
      <div
        className="relative flex h-full w-full items-center justify-center px-4 py-16 sm:px-10"
        onClick={(e) => e.stopPropagation()}
      >
        {isVideo ? (
          <video
            src={post.mediaUrl}
            poster={post.thumbnailUrl ?? undefined}
            controls
            autoPlay
            className="max-h-full max-w-full rounded-lg"
            style={{ objectFit: "contain" }}
            controlsList="nodownload"
            onContextMenu={(e) => e.preventDefault()}
          />
        ) : (
          <img
            src={post.mediaUrl ?? post.thumbnailUrl}
            alt={post.title ?? "Post"}
            className="max-h-full max-w-full select-none rounded-lg"
            style={{ objectFit: "contain" }}
            onContextMenu={(e) => e.preventDefault()}
          />
        )}
      </div>

      {/* Bottom info bar */}
      {(post.title || post.description) && (
        <div
          className="absolute inset-x-0 bottom-0 z-10 px-5 py-4"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.75), transparent)" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mx-auto max-w-lg text-center">
            {post.title && (
              <p className="text-[14px] font-bold text-white leading-snug">{post.title}</p>
            )}
            {post.description && (
              <p className="mt-1 text-[12px] text-white/60 line-clamp-2 leading-relaxed">
                {post.description}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );

  // Render via portal directly into document.body — this escapes any parent
  // element with a CSS transform (the card uses transform: scale() for its
  // remove animation), which would otherwise turn "fixed" into a local
  // containing block instead of covering the full viewport.
  if (typeof document === "undefined") return null;
  return createPortal(viewer, document.body);
}

// ─── COMPONENT ────────────────────────────────────────────────────────────────
export function BookmarkPostCard({ post, currentUserId, onRemoveBookmark, index = 0 }: {
  post:              any;
  currentUserId:     string;
  onRemoveBookmark:  (id: string) => void;
  index?:            number;
}) {
  const [isRemoving, setIsRemoving] = useState(false);
  const [showFullscreen, setShowFullscreen] = useState(false);
  const [removed, setRemoved] = useState(false);

  async function handleRemove() {
    if (isRemoving) return;
    setIsRemoving(true);
    try {
      const res = await fetch("/api/bookmarks/toggle", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ postId: post.id }),
      });
      if (!res.ok) throw new Error();
      setRemoved(true);
      setTimeout(() => onRemoveBookmark(post.id), 300);
    } catch {
      // silently fail — no alert
    } finally {
      setIsRemoving(false);
    }
  }

  // Resolve thumbnail — for videos use thumbnailUrl, for images use mediaUrl
  const thumb = post.thumbnailUrl ?? (post.mediaType === "image" ? post.mediaUrl : null);
  const isVideo = post.mediaType === "video";
  const creatorUsername = post.creator?.username ?? "";
  const creatorName     = post.creator?.name     ?? "Creator";
  const creatorAvatar   = post.creator?.avatarUrl ?? post.creator?.image ?? null;

  return (
    <div
      className="bm-card flex h-full flex-col overflow-hidden rounded-2xl border"
      style={{
        background: CARD,
        borderColor: BORDER,
        opacity:   removed ? 0 : 1,
        transform: removed ? "scale(0.96)" : "scale(1)",
        fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif",
        animation: `bmFadeUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${Math.min(index, 8) * 0.06}s both`,
      }}
    >
      <style>{CARD_STYLES}</style>

      {/* ── Media ─ */}
      <div
        className="group relative w-full cursor-pointer overflow-hidden"
        style={{ aspectRatio: "1 / 1", background: SURF }}
        onClick={() => {
          if (post.mediaUrl || post.thumbnailUrl) setShowFullscreen(true);
        }}
      >
        {/* Thumbnail */}
        <div className="bm-media-inner absolute inset-0">
          {thumb ? (
            <img
              src={thumb}
              alt={post.title ?? "Post"}
              className="h-full w-full"
              style={{ objectFit: "contain", background: "#0d0d1a" }}
            />
          ) : (
            <div className="h-full w-full" style={{ background: placeholderGrad(post.id) }} />
          )}
        </div>

        {/* Gradient overlay — always visible at bottom */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 50%)" }}
        />

        {/* Video badge */}
        {isVideo && (
          <div
            className="absolute left-2.5 top-2.5 size-7 rounded-full flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)" }}
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="white">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        )}

        {/* Remove bookmark button */}
        <button
          onClick={(e) => { e.stopPropagation(); handleRemove(); }}
          disabled={isRemoving}
          className="bm-remove absolute right-2.5 top-2.5 size-8 rounded-xl flex items-center justify-center"
          style={{
            background:   isRemoving ? "rgba(124,58,237,0.3)" : "rgba(0,0,0,0.65)",
            backdropFilter: "blur(4px)",
            border:       `1px solid ${BORDER_STRONG}`,
            cursor:       "pointer",
          }}
          title="Remove bookmark"
        >
          {isRemoving ? (
            <svg className="animate-spin size-3.5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="white" strokeWidth="4" />
              <path className="opacity-75" fill="white" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill={V} stroke={V} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
          )}
        </button>

        {/* Creator info — bottom of image */}
        <Link
          href={`/dashboard/user/feed/${creatorUsername}`}
          className="absolute bottom-0 left-0 right-0 flex items-center gap-2 px-3 py-2.5"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="size-6 flex-shrink-0 overflow-hidden rounded-full flex items-center justify-center text-[9px] font-bold text-white"
            style={{
              background: creatorAvatar ? "transparent" : placeholderGrad(post.id),
              border: "1.5px solid rgba(255,255,255,0.3)",
            }}
          >
            {creatorAvatar ? (
              <img src={creatorAvatar} className="size-full object-cover" alt="" />
            ) : (
              creatorName.charAt(0).toUpperCase()
            )}
          </div>
          <span className="flex-1 truncate text-[11px] font-bold text-white">
            {creatorName}
          </span>
          {post.creator?.isVerified && (
            <svg className="size-3.5 flex-shrink-0" viewBox="0 0 20 20" fill="#38bdf8">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" />
            </svg>
          )}
        </Link>
      </div>

      {/* ── Info ─ */}
      <div className="flex flex-1 flex-col gap-2 px-4 py-3.5">
        {/* Title */}
        {post.title && (
          <p className="text-[13px] font-bold leading-snug line-clamp-1 tracking-tight" style={{ color: TEXT }}>
            {post.title}
          </p>
        )}
        {/* Description */}
        {post.description && (
          <p className="text-[11px] leading-relaxed line-clamp-2" style={{ color: MUTED }}>
            {post.description}
          </p>
        )}
        {/* Stats row */}
        <div className="mt-auto flex items-center gap-3 pt-1">
          {/* Likes */}
          <div className="flex items-center gap-1">
            <svg width="13" height="13" viewBox="0 0 24 24" fill={P} stroke={P} strokeWidth="1.5" strokeLinecap="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            <span className="text-[11px] font-bold tabular-nums" style={{ color: MUTED }}>
              {fmt(post.likeCount ?? 0)}
            </span>
          </div>
          {/* Comments */}
          <div className="flex items-center gap-1">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={MUTED} strokeWidth="2" strokeLinecap="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span className="text-[11px] font-bold tabular-nums" style={{ color: MUTED }}>
              {fmt(post.commentCount ?? 0)}
            </span>
          </div>
          {/* Bookmarked date */}
          {post.bookmarkedAt && (
            <span className="ml-auto text-[10px] font-bold" style={{ color: "rgba(232,228,240,0.25)" }}>
              {formatDate(post.bookmarkedAt)}
            </span>
          )}
        </div>
      </div>

      {/* Fullscreen media viewer */}
      {showFullscreen && (post.mediaUrl || post.thumbnailUrl) && (
        <FullscreenMediaViewer post={post} onClose={() => setShowFullscreen(false)} />
      )}
    </div>
  );
}