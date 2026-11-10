// app/dashboard/user/messages/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { getUserConversations } from "@/lib/queries/message";
import { getUserSubscriptions } from "@/lib/queries/user";
import { ConversationList } from "@/components/messages/ConversationList";
import CreatorQuickList from "@/components/messages/CreatorQuickList";
import { getSuggestedCreators } from "@/lib/queries/suggested-creators";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const CARD = "#121222";
const BORDER = "rgba(124,58,237,0.10)";
const BORDER_STRONG = "rgba(124,58,237,0.20)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

const PAGE_STYLES = `
  @keyframes msgFadeUp {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
`;

export default async function UserMessagesPage() {
  const { user } = await requireRole("user", "creator", "agency");

  const [conversations, subscriptions, suggestedCreators] = await Promise.all([
    getUserConversations(user.id),
    getUserSubscriptions(user.id),
    getSuggestedCreators(user.id, undefined, 6),
  ]);

  return (
    <div
      className="flex h-[calc(100dvh-64px)] flex-col gap-5 md:h-[calc(100vh-88px)]"
      style={{ fontFamily: "'Inter', 'Be Vietnam Pro', -apple-system, sans-serif" }}
    >
      <style>{PAGE_STYLES}</style>

      {/* ── Header — shared pattern ── */}
      <div
        className="flex shrink-0 flex-col gap-1.5 px-4 pt-4 md:px-0 md:pt-2"
        style={{ animation: "msgFadeUp 0.4s ease both" }}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: V }}>
          Inbox
        </p>
        <div className="flex items-center gap-3">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em]" style={{ color: TEXT }}>
            Messages
          </h1>
          <span
            className="rounded-full border px-3 py-1 text-[10px] font-bold tabular-nums"
            style={{ background: "rgba(124,58,237,0.08)", borderColor: BORDER, color: "#a78bfa" }}
          >
            {conversations.length} {conversations.length === 1 ? "chat" : "chats"}
          </span>
        </div>
        <p className="text-[13px] leading-relaxed" style={{ color: MUTED }}>
          Chat with creators you subscribe to
        </p>
      </div>

      {/* ── Panes ── */}
      <div className="flex flex-1 min-h-0 flex-col gap-4 px-4 pb-4 md:px-0 lg:grid lg:grid-cols-[1fr_320px]">
        {/* Mobile: creator horizontal strip */}
        <div className="lg:hidden shrink-0">
          <CreatorQuickList
            subscriptions={subscriptions}
            conversations={conversations}
            suggestedCreators={suggestedCreators}
            mobileStrip
            currentUserId={user.id}
          />
        </div>

        {/* Conversations pane */}
        <div
          className="flex flex-1 min-h-0 flex-col overflow-hidden rounded-2xl border"
          style={{ background: CARD, borderColor: BORDER_STRONG, animation: "msgFadeUp 0.5s ease 0.05s both" }}
        >
          <ConversationList conversations={conversations} currentUserId={user.id} />
        </div>

        {/* Desktop: creator sidebar */}
        <div
          className="hidden lg:flex flex-col overflow-hidden rounded-2xl border"
          style={{ background: CARD, borderColor: BORDER_STRONG, animation: "msgFadeUp 0.5s ease 0.1s both" }}
        >
          <CreatorQuickList
            subscriptions={subscriptions}
            conversations={conversations}
            suggestedCreators={suggestedCreators}
            currentUserId={user.id}
          />
        </div>
      </div>
    </div>
  );
}

export const metadata = {
  title: "Messages · Fanzluv",
  description: "Your conversations",
};