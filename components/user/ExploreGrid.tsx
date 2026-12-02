"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { emitStatusXpEarned } from "@/lib/status-xp.client";
import { createPortal } from "react-dom";
import { CommentModal } from "@/components/feed/PostCard";
import { GiftModal, GiftSentAnimation, PostGiftOverlay, type GiftAnimationInfo } from "@/components/feed/GiftComponents";
import { trackFullscreenPostView } from "@/lib/quest-progress.client";
import { showAppToast } from "@/components/ui/app-toast";
import { CreatorSubscriptionPlanDialog } from "@/components/subscriptions/CreatorSubscriptionPlanDialog";
import { type CreatorSubscriptionPlan } from "@/lib/creator-subscription-pricing";

// ─── Types ────────────────────────────────────────────────────────────────────
type CreatorRarity = "common" | "rare" | "epic" | "legendary";
type ExplorePost = {
  id: string;
  creatorId: string;
  creatorUserId: string;
  creatorName: string;
  creatorUsername: string;
  creatorAvatarUrl: string | null;
  creatorIsVerified: boolean;
  creatorRarity: CreatorRarity;
  isSubscribed: boolean;
  standardPrice: number;
  mediaUrl: string | null;
  mediaType: "image" | "video";
  thumbnailUrl: string | null;
  caption: string | null;
  isLocked: boolean;
  ppvPrice?: number | string | null;
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  createdAt: string;
  span?: "normal" | "wide" | "tall";
};
type PostCategory = "all" | "lifestyle" | "fitness" | "art" | "music" | "gaming" | "fashion" | "cooking" | "comedy";

// ─── Rarity config ────────────────────────────────────────────────────────────
const RARITY = {
  common:    { color: "#94a3b8", icon: "◆" },
  rare:      { color: "#38bdf8", icon: "◆" },
  epic:      { color: "#a78bfa", icon: "◆" },
  legendary: { color: "#fbbf24", icon: "♦" },
};

// ─── Categories ───────────────────────────────────────────────────────────────
const CATEGORIES: { id: PostCategory; label: string }[] = [
  { id: "all",       label: "All" },
  { id: "lifestyle", label: "Lifestyle" },
  { id: "fitness",   label: "Fitness" },
  { id: "art",       label: "Art" },
  { id: "music",     label: "Music" },
  { id: "gaming",    label: "Gaming" },
  { id: "fashion",   label: "Fashion" },
  { id: "cooking",   label: "Cooking" },
  { id: "comedy",    label: "Comedy" },
];

// ─── Theme (shared dashboard palette) ────────────────────────────────────────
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
const EXPLORE_STYLES = `
  @keyframes exploreFadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes exploreScaleIn {
    from { opacity: 0; transform: scale(0.96); }
    to { opacity: 1; transform: scale(1); }
  }
  @keyframes exploreSlideUp {
    from { transform: translateY(100%); }
    to { transform: translateY(0); }
  }
  @keyframes exploreShimmer {
    0% { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }

  .explore-tile {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .explore-tile:hover {
    transform: translateY(-3px);
    box-shadow: 0 16px 40px rgba(0,0,0,0.35), 0 0 0 1px rgba(124,58,237,0.2);
  }
  .explore-tile:active {
    transform: translateY(-1px) scale(0.99);
  }

  .explore-cat-pill {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .explore-cat-pill:hover { transform: translateY(-1px); }
  .explore-cat-pill:active { transform: translateY(0) scale(0.97); }

  .explore-action-btn {
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .explore-action-btn:hover { transform: scale(1.12); }
  .explore-action-btn:active { transform: scale(0.92); }

  .explore-search {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .explore-search:focus {
    border-color: rgba(124,58,237,0.5) !important;
    box-shadow: 0 0 0 3px rgba(124,58,237,0.08);
    background: rgba(255,255,255,0.05) !important;
  }
  .explore-search::placeholder { color: rgba(232,228,240,0.3); }
  .explore-search:focus::placeholder { color: rgba(232,228,240,0.5); }

  .explore-modal-close {
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .explore-modal-close:hover {
    transform: scale(1.1);
    background: rgba(255,255,255,0.15) !important;
  }
  .explore-modal-close:active { transform: scale(0.9); }

  .explore-load-more {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .explore-load-more:hover {
    transform: translateY(-1px);
    background: rgba(124,58,237,0.12) !important;
    box-shadow: 0 8px 24px rgba(124,58,237,0.15);
  }
  .explore-load-more:active { transform: translateY(0) scale(0.98); }

  .explore-skeleton {
    background: linear-gradient(90deg, rgba(124,58,237,0.04) 25%, rgba(124,58,237,0.08) 50%, rgba(124,58,237,0.04) 75%);
    background-size: 200% 100%;
    animation: exploreShimmer 1.8s ease-in-out infinite;
  }
`;

// ─── Helpers ─────────────────────────────────────────────────────────────────
function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}
function relTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m < 1)  return "just now";
  if (m < 60) return `${m}m`;
  if (h < 24) return `${h}h`;
  if (d < 7)  return `${d}d`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
function assignSpans(posts: ExplorePost[]): ExplorePost[] {
  return posts.map((p) => ({ ...p, span: "normal" as const }));
}

const GRADIENTS = [
  "linear-gradient(135deg, #7c3aed 0%, #ef3976 100%)",
  "linear-gradient(135deg, #0ea5e9 0%, #7c3aed 100%)",
  "linear-gradient(135deg, #f59e0b 0%, #ef3976 100%)",
  "linear-gradient(135deg, #06b6d4 0%, #4ade80 100%)",
  "linear-gradient(135deg, #a78bfa 0%, #38bdf8 100%)",
  "linear-gradient(135deg, #fb923c 0%, #fbbf24 100%)",
];
function gradientFor(id: string) {
  const i = id.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return GRADIENTS[i % GRADIENTS.length];
}

// ─── Locked overlay ───────────────────────────────────────────────────────────
function LockedOverlay({ small }: { small?: boolean }) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center gap-2"
      style={{ backdropFilter: "blur(16px)", background: "rgba(13,13,26,0.5)" }}
    >
      <div
        className="rounded-full flex items-center justify-center"
        style={{
          width: small ? 28 : 42,
          height: small ? 28 : 42,
          background: "rgba(239,57,118,0.15)",
          border: "1px solid rgba(239,57,118,0.35)",
          boxShadow: "0 4px 12px rgba(239,57,118,0.15)",
        }}
      >
        <svg width={small ? 12 : 18} height={small ? 12 : 18} viewBox="0 0 24 24" fill="none" stroke="#ef3976" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </div>
      {!small && (
        <p className="text-[10px] font-bold text-white uppercase tracking-[0.12em]">Subscribe to unlock</p>
      )}
    </div>
  );
}

// ─── Post modal ───────────────────────────────────────────────────────────────
function PostModal({ post, currentUserId, onClose, onLike, onBookmark, onSubscribe, onCommentAdded }: {
  post: ExplorePost;
  currentUserId: string;
  onClose: () => void;
  onLike: (id: string) => void;
  onBookmark: (id: string) => void;
  onSubscribe: (creatorId: string, basePrice: number) => void;
  onCommentAdded: (id: string) => void;
}) {
  const router = useRouter();
  const r = RARITY[post.creatorRarity];
  const [comment, setComment] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileComments, setShowMobileComments] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [giftAnimation, setGiftAnimation] = useState<(GiftAnimationInfo & { id: number }) | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const giftAnimationSequence = useRef(0);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showMobileComments) setShowMobileComments(false);
        else if (showGiftModal) setShowGiftModal(false);
        else onClose();
      }
    };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [onClose, showGiftModal, showMobileComments]);

  const handleGiftSent = (gift: GiftAnimationInfo) => {
    const id = ++giftAnimationSequence.current;
    setGiftAnimation({ ...gift, id });
    setTimeout(() => setGiftAnimation((current) => current?.id === id ? null : current), 2200);
    setShowGiftModal(false);
  };

  // ── Mobile view ──
  if (isMobile) {
    return createPortal(
      <>
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "#08080f" }}>
          <button
            onClick={onClose}
            className="explore-modal-close absolute top-4 left-4 z-20 size-9 rounded-full flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.55)", color: "rgba(232,228,240,0.85)", backdropFilter: "blur(4px)", border: "none", cursor: "pointer" }}
          >✕</button>

          <div className="relative w-full h-full flex items-center justify-center">
            {post.mediaUrl ? (
              post.mediaType === "video" ? (
                <video src={post.mediaUrl} poster={post.thumbnailUrl ?? undefined} controls className="w-full h-full object-contain" controlsList="nodownload" onContextMenu={(e) => e.preventDefault()} />
              ) : (
                <img src={post.mediaUrl} alt={post.caption ?? "Post"} className="w-full h-full" style={{ objectFit: "contain" }} />
              )
            ) : (
              <div className="w-full h-full" style={{ background: gradientFor(post.id) }} />
            )}
            {post.isLocked && <LockedOverlay />}
            {giftAnimation && <GiftSentAnimation key={giftAnimation.id} gift={giftAnimation} />}
          </div>

          {/* Bottom overlay */}
          <div className="absolute bottom-0 left-0 right-0 px-4 pb-5 pt-10 pr-20" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.88) 0%, transparent 100%)" }}>
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="rounded-full overflow-hidden flex-shrink-0" style={{ width: 34, height: 34, border: `1.5px solid ${r.color}` }}>
                {post.creatorAvatarUrl ? (
                  <img src={post.creatorAvatarUrl} className="size-full object-cover" alt={post.creatorName} />
                ) : (
                  <div className="size-full flex items-center justify-center font-bold text-white text-[12px]" style={{ background: gradientFor(post.creatorId) }}>
                    {post.creatorName.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <p className="text-[13px] font-bold text-white flex-1 truncate">{post.creatorName}</p>
              {!post.isSubscribed && (
                <button onClick={() => onSubscribe(post.creatorId, post.standardPrice)} className="flex-shrink-0 rounded-lg px-3 py-1.5 text-[10px] font-bold border transition-all active:scale-95" style={{ background: `${r.color}15`, borderColor: `${r.color}40`, color: r.color, cursor: "pointer" }}>
                  Subscribe
                </button>
              )}
            </div>
            {post.caption && (
              <p className="text-[12px] text-white/85 leading-snug mb-3 line-clamp-2">
                {post.isLocked && !post.ppvPrice ? <span className="text-white/40">🔒 Subscribe to read the caption…</span> : post.caption}
              </p>
            )}
          </div>

          <div className="absolute bottom-6 right-4 z-10 flex flex-col items-center gap-5">
              <button aria-label="Like post" onClick={() => onLike(post.id)} className="explore-action-btn flex flex-col items-center gap-1" style={{ background: "none", border: "none", cursor: "pointer" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill={post.isLiked ? "#ef3976" : "none"} stroke={post.isLiked ? "#ef3976" : "white"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
                <span className="text-[12px] font-bold text-white">{fmt(post.likeCount)}</span>
              </button>
              <button aria-label="View comments" onClick={() => setShowMobileComments(true)} className="explore-action-btn flex flex-col items-center gap-1" style={{ background: "none", border: "none", cursor: "pointer" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                <span className="text-[12px] font-bold text-white">{fmt(post.commentCount)}</span>
              </button>
              {currentUserId !== post.creatorUserId && (
                <button aria-label="Send a gift" onClick={() => setShowGiftModal(true)} className="explore-action-btn flex flex-col items-center gap-1" style={{ background: "none", border: "none", cursor: "pointer" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 12 20 22 4 22 4 12"/>
                    <rect x="2" y="7" width="20" height="5"/>
                    <line x1="12" y1="22" x2="12" y2="7"/>
                    <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/>
                    <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>
                  </svg>
                  <span className="text-[11px] font-bold text-white">Gift</span>
                </button>
              )}
              <PostGiftOverlay postId={post.id} />
              <button aria-label={post.isBookmarked ? "Remove bookmark" : "Bookmark post"} onClick={() => onBookmark(post.id)} className="explore-action-btn" style={{ background: "none", border: "none", cursor: "pointer" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill={post.isBookmarked ? "#7c3aed" : "none"} stroke={post.isBookmarked ? "#7c3aed" : "white"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                </svg>
              </button>
          </div>
        </div>
        {showMobileComments && (
          <CommentModal
            post={post}
            currentUserId={currentUserId}
            onClose={() => setShowMobileComments(false)}
            onCommentAdded={() => onCommentAdded(post.id)}
          />
        )}
        {showGiftModal && (
          <GiftModal
            post={post}
            onClose={() => setShowGiftModal(false)}
            onGiftSent={handleGiftSent}
          />
        )}
      </>,
      document.body
    );
  }

  // ── Desktop view — fixed height, anchored from top so it never overflows ──
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6"
      style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)", paddingTop: "4vh", paddingBottom: "4vh" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="relative flex w-full max-w-5xl rounded-2xl overflow-hidden"
        style={{ height: "min(84vh, 860px)", background: CARD, boxShadow: "0 32px 80px rgba(0,0,0,0.6)", animation: "exploreScaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both" }}
      >
        <button onClick={onClose} className="explore-modal-close absolute top-3.5 right-3.5 z-20 size-8 rounded-full flex items-center justify-center" style={{ background: "rgba(0,0,0,0.5)", color: "rgba(232,228,240,0.8)", border: "none", cursor: "pointer" }}>✕</button>

        {/* Left: media */}
        <div className="relative flex-1 min-w-0" style={{ background: "#0d0d1a" }}>
          {post.mediaUrl ? (
            post.mediaType === "video" ? (
              <video src={post.mediaUrl} poster={post.thumbnailUrl ?? undefined} controls className="absolute inset-0 w-full h-full" style={{ objectFit: "contain" }} controlsList="nodownload" onContextMenu={(e) => e.preventDefault()} />
            ) : (
              <img src={post.mediaUrl} alt={post.caption ?? "Post"} className="absolute inset-0 w-full h-full" style={{ objectFit: "contain" }} />
            )
          ) : (
            <div className="absolute inset-0" style={{ background: gradientFor(post.id) }} />
          )}
          {post.isLocked && <LockedOverlay />}
        </div>

        {/* Right: details */}
        <div className="w-80 flex-shrink-0 flex flex-col border-l h-full" style={{ borderColor: BORDER_STRONG }}>
          {/* Creator header */}
          <div className="flex items-center gap-3 px-4 py-4 border-b" style={{ borderColor: BORDER }}>
            <div className="rounded-full overflow-hidden flex-shrink-0" style={{ width: 44, height: 44, border: `2px solid ${r.color}`, boxShadow: `0 0 12px ${r.color}30` }}>
              {post.creatorAvatarUrl ? (
                <img src={post.creatorAvatarUrl} className="size-full object-cover" alt={post.creatorName} />
              ) : (
                <div className="size-full flex items-center justify-center font-bold text-white text-[15px]" style={{ background: gradientFor(post.creatorId) }}>
                  {post.creatorName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-[14px] font-bold truncate" style={{ color: TEXT }}>{post.creatorName}</p>
                {post.creatorIsVerified && (
                  <svg className="size-4 flex-shrink-0" viewBox="0 0 20 20" fill={r.color}>
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"/>
                  </svg>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <p className="text-[11px]" style={{ color: MUTED }}>@{post.creatorUsername}</p>
                <span style={{ color: r.color, fontSize: 8 }}>{r.icon}</span>
                <span className="text-[9px] font-bold capitalize" style={{ color: r.color }}>{post.creatorRarity}</span>
              </div>
            </div>
            {post.isSubscribed ? (
              <button onClick={() => router.push(`/dashboard/user/message/${post.creatorUserId}`)} className="flex-shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold text-white transition-all hover:opacity-90 active:scale-95" style={{ background: GRAD, border: "none", cursor: "pointer" }}>
                Message
              </button>
            ) : (
              <button onClick={() => onSubscribe(post.creatorId, post.standardPrice)} className="flex-shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold border transition-all hover:opacity-80 active:scale-95" style={{ background: `${r.color}12`, borderColor: `${r.color}35`, color: r.color, cursor: "pointer" }}>
                Subscribe
              </button>
            )}
          </div>

          {/* Caption + comments */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 flex flex-col gap-4">
            {post.caption && (
              <div className="flex gap-3">
                <div className="rounded-full overflow-hidden flex-shrink-0 size-8" style={{ border: `1.5px solid ${r.color}50` }}>
                  {post.creatorAvatarUrl ? (
                    <img src={post.creatorAvatarUrl} className="size-full object-cover" alt="" />
                  ) : (
                    <div className="size-full flex items-center justify-center font-bold text-white text-[10px]" style={{ background: gradientFor(post.creatorId) }}>
                      {post.creatorName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-[12px] leading-relaxed" style={{ color: "rgba(232,228,240,0.72)" }}>
                    <span className="font-bold mr-1.5" style={{ color: TEXT }}>{post.creatorName}</span>
                    {post.isLocked && !post.ppvPrice ? <span style={{ color: "rgba(232,228,240,0.3)" }}>🔒 Subscribe to read the full caption…</span> : post.caption}
                  </p>
                  <p className="text-[10px] mt-1" style={{ color: "rgba(232,228,240,0.25)" }}>{relTime(post.createdAt)}</p>
                </div>
              </div>
            )}
            {post.isLocked && (
              <div className="rounded-xl border p-4 flex flex-col gap-3" style={{ background: "rgba(239,57,118,0.05)", borderColor: "rgba(239,57,118,0.2)" }}>
                <p className="text-[12px] font-bold" style={{ color: TEXT }}>🔒 This post is exclusive to subscribers</p>
                <p className="text-[11px]" style={{ color: MUTED }}>Subscribe to {post.creatorName} to see the full post, caption and comments.</p>
                <button onClick={() => onSubscribe(post.creatorId, post.standardPrice)} className="w-full py-2.5 rounded-xl text-[12px] font-bold text-white transition-all hover:opacity-90 active:scale-[0.98]" style={{ background: GRAD, border: "none", cursor: "pointer", boxShadow: "0 4px 16px rgba(124,58,237,0.3)" }}>
                  Subscribe Now
                </button>
              </div>
            )}
            {!post.isLocked && (
              <div className="flex flex-col gap-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(232,228,240,0.25)" }}>
                  Comments · {fmt(post.commentCount)}
                </p>
                {[
                  { user: "fan_user1", text: "This is amazing! 🔥", time: "2h" },
                  { user: "superfan99", text: "Absolutely love this content 💜", time: "5h" },
                  { user: "user_xyz", text: "Keep it up! 🙌", time: "1d" },
                ].map((c, i) => (
                  <div key={i} className="flex gap-2.5">
                    <div className="size-7 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white" style={{ background: GRADIENTS[i % GRADIENTS.length] }}>
                      {c.user[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-[12px] leading-relaxed" style={{ color: "rgba(232,228,240,0.72)" }}>
                        <span className="font-bold mr-1.5" style={{ color: TEXT }}>{c.user}</span>{c.text}
                      </p>
                      <p className="text-[10px] mt-0.5" style={{ color: "rgba(232,228,240,0.25)" }}>{c.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions bar */}
          <div className="border-t px-4 py-3 flex flex-col gap-3 flex-shrink-0" style={{ borderColor: BORDER }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button onClick={() => onLike(post.id)} className="explore-action-btn flex items-center gap-1.5" style={{ background: "none", border: "none", cursor: "pointer" }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill={post.isLiked ? "#ef3976" : "none"} stroke={post.isLiked ? "#ef3976" : "rgba(232,228,240,0.6)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                  </svg>
                  <span className="text-[12px] font-bold" style={{ color: post.isLiked ? "#ef3976" : "rgba(232,228,240,0.6)" }}>{fmt(post.likeCount)}</span>
                </button>
                <button onClick={() => inputRef.current?.focus()} className="explore-action-btn flex items-center gap-1.5" style={{ background: "none", border: "none", cursor: "pointer" }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(232,228,240,0.6)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                  </svg>
                  <span className="text-[12px] font-bold" style={{ color: "rgba(232,228,240,0.6)" }}>{fmt(post.commentCount)}</span>
                </button>
              </div>
              <button onClick={() => onBookmark(post.id)} className="explore-action-btn" style={{ background: "none", border: "none", cursor: "pointer" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill={post.isBookmarked ? "#7c3aed" : "none"} stroke={post.isBookmarked ? "#7c3aed" : "rgba(232,228,240,0.6)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                </svg>
              </button>
            </div>
            <p className="text-[10px] uppercase tracking-[0.1em]" style={{ color: "rgba(232,228,240,0.2)" }}>{relTime(post.createdAt)}</p>
            {!post.isLocked && (
              <div className="flex items-center gap-2 border-t pt-3" style={{ borderColor: "rgba(124,58,237,0.08)" }}>
                <input ref={inputRef} type="text" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment…" className="flex-1 bg-transparent outline-none text-[12px]" style={{ color: TEXT, fontFamily: "inherit" }} onKeyDown={(e) => { if (e.key === "Enter" && comment.trim()) setComment(""); }} />
                {comment.trim() && (
                  <button onClick={() => setComment("")} className="text-[11px] font-bold" style={{ color: V, background: "none", border: "none", cursor: "pointer" }}>Post</button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Mobile comments sheet ────────────────────────────────────────────────────
// ─── Grid tile ────────────────────────────────────────────────────────────────
function GridTile({ post, onClick }: { post: ExplorePost; onClick: () => void }) {
  const thumbSrc = post.thumbnailUrl ?? (post.mediaType === "image" ? post.mediaUrl : null);
  return (
    <div
      onClick={onClick}
      className="explore-tile relative overflow-hidden rounded-xl cursor-pointer group"
      style={{ background: SURF, aspectRatio: "1 / 1", border: `1px solid ${BORDER}` }}
    >
      {thumbSrc ? (
        <img src={thumbSrc} alt={post.caption ?? ""} className="absolute inset-0 w-full h-full transition-transform duration-500 group-hover:scale-[1.04]" style={{ objectFit: "cover", background: "#0d0d1a" }} />
      ) : (
        <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-[1.04]" style={{ background: gradientFor(post.id) }} />
      )}
      <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.55) 0%, transparent 45%)" }} />
      <div className="absolute inset-0 rounded-xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{ boxShadow: "inset 0 0 0 1.5px rgba(124,58,237,0.35)" }} />
      {post.mediaType === "video" && !post.isLocked && (
        <div className="absolute top-2.5 right-2.5 size-7 rounded-full flex items-center justify-center z-10" style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
        </div>
      )}
      {post.isLocked && <LockedOverlay small />}
      {/* Hover overlay */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end z-10">
        <div className="p-3 flex flex-col gap-1.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill={post.isLiked ? "#ef3976" : "white"} stroke={post.isLiked ? "#ef3976" : "white"} strokeWidth="2" strokeLinecap="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
              <span className="text-white text-[10px] font-bold">{fmt(post.likeCount)}</span>
            </div>
            <div className="flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              <span className="text-white text-[10px] font-bold">{fmt(post.commentCount)}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="size-5 rounded-full overflow-hidden flex-shrink-0" style={{ border: `1.5px solid ${RARITY[post.creatorRarity].color}` }}>
              {post.creatorAvatarUrl ? (
                <img src={post.creatorAvatarUrl} className="size-full object-cover" alt="" />
              ) : (
                <div className="size-full flex items-center justify-center text-[8px] font-bold text-white" style={{ background: gradientFor(post.creatorId) }}>
                  {post.creatorName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <span className="text-white text-[10px] font-bold truncate">{post.creatorName}</span>
            {post.creatorIsVerified && (
              <svg className="size-3 flex-shrink-0" viewBox="0 0 20 20" fill={RARITY[post.creatorRarity].color}>
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"/>
              </svg>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Skeleton grid ────────────────────────────────────────────────────────────
function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
      {[...Array(9)].map((_, i) => (
        <div key={i} className="explore-skeleton rounded-xl" style={{ aspectRatio: "1 / 1", border: `1px solid ${BORDER}` }} />
      ))}
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
interface ExploreGridProps {
  initialPosts?: ExplorePost[];
  currentUserId: string;
}

export default function ExploreGrid({ initialPosts = [], currentUserId }: ExploreGridProps) {
  const [posts, setPosts]               = useState<ExplorePost[]>(() => assignSpans(initialPosts));
  const [activeCategory, setCategory]   = useState<PostCategory>("all");
  const [search, setSearch]             = useState("");
  const [selectedPost, setSelectedPost] = useState<ExplorePost | null>(null);
  const [isLoading, setIsLoading]       = useState(initialPosts.length === 0);
  const [isLoadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore]           = useState(true);
  const [page, setPage]                 = useState(0);
  const [selectedSubscriptionPlan, setSelectedSubscriptionPlan] = useState<CreatorSubscriptionPlan>("yearly");
  const [isSubscriptionDialogOpen, setIsSubscriptionDialogOpen] = useState(false);
  const [pendingCreatorId, setPendingCreatorId] = useState<string | null>(null);
  const [pendingCreatorPrice, setPendingCreatorPrice] = useState<number>(0);

  const fetchPosts = useCallback(async (cat: PostCategory, q: string, pg: number, append = false) => {
    if (!append) setIsLoading(true);
    else setLoadingMore(true);
    try {
      const params = new URLSearchParams({ category: cat, search: q, page: String(pg), limit: "18" });
      const res = await fetch(`/api/discover/posts?${params}`);
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      const withSpans = assignSpans(data.posts ?? []);
      setPosts((prev) => append ? [...prev, ...withSpans] : withSpans);
      setHasMore(data.hasMore ?? false);
    } catch {} finally {
      setIsLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (initialPosts.length === 0) fetchPosts(activeCategory, search, 0);
  }, []);

  const handleCategoryChange = (cat: PostCategory) => {
    setCategory(cat);
    setPage(0);
    fetchPosts(cat, search, 0);
  };
  const handleSearch = (q: string) => {
    setSearch(q);
    setPage(0);
    fetchPosts(activeCategory, q, 0);
  };
  const handleLoadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchPosts(activeCategory, search, next, true);
  };

  const handleLike = useCallback(async (postId: string) => {
    setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, isLiked: !p.isLiked, likeCount: p.isLiked ? p.likeCount - 1 : p.likeCount + 1 } : p));
    setSelectedPost((prev) => prev?.id === postId ? { ...prev, isLiked: !prev.isLiked, likeCount: prev.isLiked ? prev.likeCount - 1 : prev.likeCount + 1 } : prev);
    await fetch("/api/posts/like", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId }) }).catch(() => null);
  }, []);

  const handleBookmark = useCallback(async (postId: string) => {
    setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, isBookmarked: !p.isBookmarked } : p));
    setSelectedPost((prev) => prev?.id === postId ? { ...prev, isBookmarked: !prev.isBookmarked } : prev);
    await fetch("/api/posts/bookmark", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId }) }).catch(() => null);
  }, []);

  const handleSubscribe = useCallback((creatorId: string, basePrice: number) => {
    setPendingCreatorId(creatorId);
    setPendingCreatorPrice(basePrice);
    setIsSubscriptionDialogOpen(true);
  }, []);

  const handlePurchaseSubscription = useCallback(async () => {
    if (!pendingCreatorId) return;
    try {
      const response = await fetch("/api/subscriptions/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorId: pendingCreatorId,
          tier: "standard",
          plan: selectedSubscriptionPlan,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Subscription failed");
      emitStatusXpEarned(data.statusXpAwarded);
      showAppToast("Successfully subscribed!", "success", "✨");
      setPosts((prev) => prev.map((p) => p.creatorId === pendingCreatorId ? { ...p, isSubscribed: true } : p));
      setSelectedPost((prev) => prev?.creatorId === pendingCreatorId ? { ...prev, isSubscribed: true } : prev);
      setIsSubscriptionDialogOpen(false);
      setPendingCreatorId(null);
    } catch (error) {
      showAppToast(error instanceof Error ? error.message : "Subscription failed", "error");
    }
  }, [pendingCreatorId, selectedSubscriptionPlan]);

  const handleCommentAdded = useCallback((postId: string) => {
    setPosts((prev) => prev.map((p) => p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p));
    setSelectedPost((prev) => prev?.id === postId ? { ...prev, commentCount: prev.commentCount + 1 } : prev);
  }, []);

  return (
    // ── Shared page container — same max width as every other dashboard page ──
    <div
      className="mx-auto flex w-full max-w-6xl flex-col gap-7"
      style={{ fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif", color: TEXT }}
    >
      <style>{EXPLORE_STYLES}</style>

      {/* ── Header — shared pattern (eyebrow / gradient title / subtitle + right slot) ── */}
      <div className="flex flex-col gap-5" style={{ animation: "exploreFadeIn 0.5s ease both" }}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2.5">
           
            <h1 className="text-[30px] font-extrabold leading-tight tracking-[-0.02em]" style={{ color: TEXT }}>
              Discover{" "}
              <span style={{ background: GRAD, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                Creators
              </span>
            </h1>
            <p className="text-[14px] leading-relaxed" style={{ color: MUTED }}>
              Explore content from creators you don&apos;t follow yet
            </p>
          </div>

          {/* Search — right-aligned in the header row */}
          <div className="relative w-full sm:w-64 sm:flex-shrink-0">
            <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 size-3.5" viewBox="0 0 24 24" fill="none" stroke="rgba(232,228,240,0.3)" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search posts, creators…"
              className="explore-search w-full rounded-xl border pl-10 pr-4 py-2.5 text-[12px] outline-none"
              style={{ background: "rgba(255,255,255,0.03)", borderColor: BORDER_STRONG, color: TEXT, fontFamily: "inherit" }}
            />
          </div>
        </div>

        {/* Category pills */}
        <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className="explore-cat-pill rounded-full border px-4 py-2 text-[11px] font-bold whitespace-nowrap flex-shrink-0"
                style={active
                  ? { background: GRAD, color: "#fff", border: "1px solid transparent", boxShadow: "0 4px 16px rgba(124,58,237,0.3)", cursor: "pointer" }
                  : { background: "rgba(255,255,255,0.02)", borderColor: BORDER_STRONG, color: MUTED, cursor: "pointer" }
                }
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Grid ─ */}
      {isLoading ? (
        <GridSkeleton />
      ) : posts.length === 0 ? (
        <div
          className="flex flex-col items-center gap-4 rounded-2xl border py-24 text-center"
          style={{ background: CARD, borderColor: BORDER, animation: "exploreFadeIn 0.5s ease both" }}
        >
          <div className="size-16 rounded-2xl flex items-center justify-center text-3xl" style={{ background: "rgba(124,58,237,0.06)", border: `1px solid ${BORDER}` }}>
            🔍
          </div>
          <div>
            <p className="text-[16px] font-bold tracking-tight" style={{ color: TEXT }}>No posts found</p>
            <p className="text-[13px] mt-1" style={{ color: MUTED }}>Try a different search or category</p>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {posts.map((post) => (
              <GridTile key={post.id} post={post} onClick={() => {
                setSelectedPost(post);
                void trackFullscreenPostView(post.id, currentUserId);
              }} />
            ))}
            {isLoadingMore && [...Array(3)].map((_, i) => (
              <div key={`skel-${i}`} className="explore-skeleton rounded-xl" style={{ aspectRatio: "1 / 1", border: `1px solid ${BORDER}` }} />
            ))}
          </div>
          {hasMore && !isLoadingMore && (
            <div className="flex justify-center pt-1">
              <button onClick={handleLoadMore} className="explore-load-more flex items-center gap-2 rounded-xl px-6 py-3 text-[12px] font-bold border" style={{ background: "rgba(124,58,237,0.05)", borderColor: BORDER_STRONG, color: "#a78bfa", cursor: "pointer" }}>
                Load More
              </button>
            </div>
          )}
        </>
      )}

      {/* ── Post modal ── */}
      {selectedPost && (
        <PostModal
          post={selectedPost}
          currentUserId={currentUserId}
          onClose={() => setSelectedPost(null)}
          onLike={handleLike}
          onBookmark={handleBookmark}
          onSubscribe={handleSubscribe}
          onCommentAdded={handleCommentAdded}
        />
      )}

      {/* Subscription plan dialog */}
      <CreatorSubscriptionPlanDialog
        open={isSubscriptionDialogOpen}
        selectedPlan={selectedSubscriptionPlan}
        basePrice={pendingCreatorPrice}
        isPurchasing={false}
        onSelectPlan={setSelectedSubscriptionPlan}
        onPurchase={handlePurchaseSubscription}
        onClose={() => {
          setIsSubscriptionDialogOpen(false);
          setPendingCreatorId(null);
        }}
      />
    </div>
  );
}