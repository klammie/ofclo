"use client";
// components/bookmarks/BookmarksGrid.tsx
import { useState } from "react";
import Link from "next/link";
import { BookmarkPostCard } from "./BookmarkPostCard";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const CARD = "#121222";
const BORDER = "rgba(124,58,237,0.10)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

const BM_STYLES = `
  @keyframes bmFadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes bmFloat {
    0%, 100% { transform: translateY(0); }
    50%      { transform: translateY(-8px); }
  }
  .bm-cta {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .bm-cta:hover {
    transform: translateY(-2px) scale(1.02);
    box-shadow: 0 14px 36px rgba(124,58,237,0.3);
  }
  .bm-cta:active {
    transform: translateY(0) scale(0.98);
  }
`;

export function BookmarksGrid({ posts, currentUserId }: {
  posts: any[];
  currentUserId: string;
}) {
  const [bookmarkedPosts, setBookmarkedPosts] = useState(posts);

  function handleRemoveBookmark(postId: string) {
    setBookmarkedPosts((prev) => prev.filter((post) => post.id !== postId));
  }

  if (bookmarkedPosts.length === 0) {
    return (
      <div
        className="flex flex-col items-center gap-6 rounded-3xl border py-24 px-6 text-center"
        style={{
          background: CARD,
          borderColor: BORDER,
          animation: "bmFadeUp 0.5s ease both",
        }}
      >
        <style>{BM_STYLES}</style>
        <div
          className="flex size-20 items-center justify-center rounded-3xl border text-4xl"
          style={{
            background: "rgba(124,58,237,0.07)",
            borderColor: BORDER,
            animation: "bmFloat 4s ease-in-out infinite",
          }}
        >
          🔖
        </div>
        <div>
          <p className="text-[18px] font-extrabold tracking-tight" style={{ color: TEXT }}>
            No bookmarks yet
          </p>
          <p className="mt-2 max-w-xs text-[13px] leading-relaxed" style={{ color: MUTED }}>
            Tap the bookmark icon on any post to save it here for later
          </p>
        </div>
        <Link
          href="/dashboard/user/discover"
          className="bm-cta rounded-xl px-6 py-3.5 text-[13px] font-bold text-white"
          style={{
            background: GRAD,
            boxShadow: "0 8px 24px rgba(124,58,237,0.25)",
            textDecoration: "none",
          }}
        >
          Discover Posts →
        </Link>
      </div>
    );
  }

  return (
    <>
      <style>{BM_STYLES}</style>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {bookmarkedPosts.map((post, i) => (
          <BookmarkPostCard
            key={post.id}
            post={post}
            currentUserId={currentUserId}
            onRemoveBookmark={handleRemoveBookmark}
            index={i}
          />
        ))}
      </div>
    </>
  );
}