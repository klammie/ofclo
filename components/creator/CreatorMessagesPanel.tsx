import Link from "next/link";
import { ChevronRight, MessageSquare } from "lucide-react";

type Conversation = {
  conversationId: string;
  otherUser: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string | null;
  };
  lastMessageContent: string | null;
  lastMessageAt: Date | string | null;
  unreadCount: number;
};

function formatMessageTime(date: Date | string | null) {
  if (!date) return "No messages yet";

  const parsedDate = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "No messages yet";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsedDate);
}

export function CreatorMessagesPanel({
  conversations,
}: {
  conversations: Conversation[];
}) {
  const recentConversations = conversations.slice(0, 5);

  return (
    <section className="rounded-xl border border-white/6 bg-zinc-900/60">
      <div className="flex items-center justify-between border-b border-white/6 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-white">Recent messages</h2>
          <p className="mt-0.5 text-xs text-zinc-500">Keep up with your subscribers</p>
        </div>
        <Link
          href="/dashboard/creator/messages"
          className="flex items-center gap-1 text-xs font-medium text-pink-400 transition-colors hover:text-pink-300"
        >
          View all
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {recentConversations.length === 0 ? (
        <div className="flex flex-col items-center px-5 py-12 text-center">
          <MessageSquare className="h-6 w-6 text-zinc-600" />
          <p className="mt-3 text-sm font-medium text-zinc-400">No conversations yet</p>
          <p className="mt-1 text-xs text-zinc-600">Messages from subscribers will appear here.</p>
        </div>
      ) : (
        <div className="divide-y divide-white/5">
          {recentConversations.map((conversation) => (
            <Link
              key={conversation.conversationId}
              href={`/dashboard/creator/messages/${conversation.otherUser.id}`}
              className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-white/3"
            >
              {conversation.otherUser.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={conversation.otherUser.avatarUrl}
                  alt=""
                  className="h-9 w-9 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-pink-500/15 text-sm font-semibold text-pink-400">
                  {conversation.otherUser.name.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-3">
                  <span className="truncate text-sm font-medium text-white">
                    {conversation.otherUser.name}
                  </span>
                  <span className="shrink-0 text-[10px] text-zinc-600">
                    {formatMessageTime(conversation.lastMessageAt)}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-xs text-zinc-500">
                  {conversation.lastMessageContent ?? "Start a conversation"}
                </span>
              </span>
              {conversation.unreadCount > 0 && (
                <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-pink-500 px-1 text-[10px] font-bold text-white">
                  {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}