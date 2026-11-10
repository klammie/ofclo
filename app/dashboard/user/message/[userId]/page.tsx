// app/dashboard/user/message/[userId]/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { user, profiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ChatWindow } from "@/components/messages/ChatWindow";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getMessageHistoryWithUnlocks } from "@/lib/queries/message";
import { getCreatorDmAccess } from "@/lib/messages/dm-access";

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

const CHAT_PAGE_STYLES = `
  @keyframes chatFadeUp {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes chatPulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.4; }
  }
  .chat-btn {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .chat-btn:hover {
    transform: translateY(-1px);
    border-color: rgba(124,58,237,0.35) !important;
    background: rgba(124,58,237,0.1) !important;
    color: #e8e4f0 !important;
  }
  .chat-btn:active {
    transform: translateY(0) scale(0.94);
  }
`;

export default async function ChatPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const session = await requireRole("creator", "user", "agency");
  const { userId: otherUserId } = await params;
  const isCreator = session.user.role === "creator";

  const [otherUserData] = await db
    .select({ user: user, profile: profiles })
    .from(user)
    .leftJoin(profiles, eq(user.id, profiles.id))
    .where(eq(user.id, otherUserId))
    .limit(1);

  if (!otherUserData) redirect("/dashboard/user/messages");

  const [messageHistory, dmAccess] = await Promise.all([
    getMessageHistoryWithUnlocks(session.user.id, otherUserId, 50),
    session.user.role === "user"
      ? getCreatorDmAccess(session.user.id, otherUserId)
      : Promise.resolve(null),
  ]);

  const otherUser = {
    id:        otherUserData.user.id,
    name:      otherUserData.user.name,
    username:  otherUserData.profile?.username ?? otherUserData.user.email.split("@")[0],
    avatarUrl: otherUserData.profile?.avatarUrl ?? otherUserData.user.image ?? null,
  };

  return (
    <div
      className="flex h-[calc(100dvh-64px)] flex-col px-4 py-4 md:h-[calc(100vh-88px)] md:px-0 md:py-6"
      style={{ fontFamily: "'Inter', 'Be Vietnam Pro', -apple-system, sans-serif" }}
    >
      <style>{CHAT_PAGE_STYLES}</style>

      <div
        className="mx-auto flex w-full max-w-4xl flex-1 min-h-0 flex-col overflow-hidden rounded-2xl border"
        style={{
          background: CARD,
          borderColor: BORDER_STRONG,
          boxShadow: "0 24px 64px rgba(0,0,0,0.35)",
          animation: "chatFadeUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) both",
        }}
      >
        {/* ── Chat header ── */}
        <div
          className="flex shrink-0 items-center gap-3 border-b px-4 py-3"
          style={{ borderColor: BORDER, background: SURF }}
        >
          {/* Back */}
          <Link
            href={isCreator ? "/dashboard/creator/message" : "/dashboard/user/message"}
            className="chat-btn flex size-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              background: "rgba(124,58,237,0.08)",
              border: `1px solid ${BORDER}`,
              color: MUTED,
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M15 19l-7-7 7-7" />
            </svg>
          </Link>

          {/* Avatar */}
          <div
            className="size-10 shrink-0 overflow-hidden rounded-full flex items-center justify-center font-bold text-white text-[14px]"
            style={{
              border: `2px solid ${V}60`,
              boxShadow: `0 0 0 2px ${CARD}, 0 0 14px rgba(124,58,237,0.25)`,
              background: otherUser.avatarUrl ? "transparent" : GRAD,
            }}
          >
            {otherUser.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={otherUser.avatarUrl} alt={otherUser.name} className="size-full object-cover" />
            ) : (
              otherUser.name.charAt(0).toUpperCase()
            )}
          </div>

          {/* Name */}
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-bold truncate tracking-tight" style={{ color: TEXT }}>
              {otherUser.name}
            </p>
            <p className="text-[11px] truncate" style={{ color: MUTED }}>@{otherUser.username}</p>
          </div>

          {/* Online chip */}
          <span
            className="flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold"
            style={{ background: "rgba(74,222,128,0.07)", borderColor: "rgba(74,222,128,0.25)", color: "#4ade80" }}
          >
            <span className="size-1.5 rounded-full" style={{ background: "#4ade80", animation: "chatPulse 2s ease-in-out infinite" }} />
            Online
          </span>
        </div>

        {/* ── Chat window ── */}
        <div className="flex-1 min-h-0">
          <ChatWindow
            otherUser={otherUser}
            initialMessages={messageHistory}
            currentUserId={session.user.id}
            isCreator={isCreator}
            initialDmAccess={dmAccess}
          />
        </div>
      </div>
    </div>
  );
}