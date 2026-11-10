// app/dashboard/user/bookmarks/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { getBookmarkedPosts } from "@/lib/queries/bookmarks";
import { BookmarksGrid } from "@/components/bookmarks/BookmarksGrid";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const BORDER = "rgba(124,58,237,0.18)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

export default async function BookmarksPage() {
  const { user } = await requireRole("user", "creator", "agency");
  const bookmarkedPosts = await getBookmarkedPosts(user.id);

  return (
    // ── Shared page container — identical width/padding on every page ──
    <div
      className="mx-auto flex w-full max-w-6xl flex-col gap-8"
      style={{ fontFamily: "'Inter', 'Be Vietnam Pro', -apple-system, sans-serif" }}
    >
      {/* ── Header — shared pattern ── */}
      <div className="flex flex-col gap-2.5">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: V }}>
          Saved Collection
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-[30px] font-extrabold leading-tight tracking-[-0.02em]" style={{ color: TEXT }}>
            My{" "}
            <span
              style={{
                background: GRAD,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Bookmarks
            </span>
          </h1>
          <span
            className="rounded-full border px-3 py-1 text-[10px] font-bold tabular-nums"
            style={{ background: "rgba(124,58,237,0.08)", borderColor: BORDER, color: "#a78bfa" }}
          >
            {bookmarkedPosts.length} saved
          </span>
        </div>
        <p className="text-[14px] leading-relaxed" style={{ color: MUTED }}>
          Posts you&apos;ve saved to revisit anytime
        </p>
      </div>

      {/* ── Grid ─ */}
      <BookmarksGrid posts={bookmarkedPosts} currentUserId={user.id} />
    </div>
  );
}

export const metadata = {
  title: "Bookmarks - Fanzluv",
  description: "Your saved posts",
};