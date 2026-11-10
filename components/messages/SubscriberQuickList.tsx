// components/messages/SubscriberQuickList.tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronRight, Crown, MessageSquare, Search, Users } from "lucide-react";
import type { SubscriberWithDetails } from "@/lib/types";
import type { ConversationWithUser } from "@/lib/queries/message";

interface SubscriberQuickListProps {
  subscribers: SubscriberWithDetails[];
  conversations: ConversationWithUser[];
}

export function SubscriberQuickList({ subscribers, conversations }: SubscriberQuickListProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  const conversationUserIds = new Set(conversations.map((conv) => conv.otherUser.id));

  // Bug fix: the original checked `username` twice; now searches name + username
  const q = searchQuery.trim().toLowerCase();
  const filteredSubscribers = subscribers.filter(
    (sub) =>
      sub.name?.toLowerCase().includes(q) || sub.username?.toLowerCase().includes(q)
  );

  const subscribersWithConversations = filteredSubscribers.filter((sub) =>
    conversationUserIds.has(sub.userId)
  );
  const subscribersWithoutConversations = filteredSubscribers.filter(
    (sub) => !conversationUserIds.has(sub.userId)
  );

  function handleStartConversation(userId: string) {
    // Bug fix: was routing to /dashboard/user/message/… — the creator chat
    // route is /dashboard/creator/messages/[userId]
    router.push(`/dashboard/creator/messages/${userId}`);
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b border-white/6 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Subscribers</h3>
          <span className="text-xs tabular-nums text-zinc-500">
            {filteredSubscribers.length} of {subscribers.length}
          </span>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder="Search subscribers…"
            aria-label="Search subscribers"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-white/6 bg-zinc-950/60 py-2 pl-9 pr-3 text-sm text-white outline-none transition-colors placeholder:text-zinc-500 focus:border-pink-500/50"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-2">
        {filteredSubscribers.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-white/4 text-zinc-500">
              <Users className="h-5 w-5" />
            </span>
            <p className="mt-3 text-sm text-zinc-400">
              {searchQuery ? "No subscribers found" : "No subscribers yet"}
            </p>
          </div>
        ) : (
          <>
            {subscribersWithoutConversations.length > 0 && (
              <div className="mb-4">
                <SectionLabel>New conversation</SectionLabel>
                <div className="space-y-0.5">
                  {subscribersWithoutConversations.map((subscriber) => (
                    <SubscriberItem
                      key={subscriber.userId}
                      subscriber={subscriber}
                      hasConversation={false}
                      onClick={() => handleStartConversation(subscriber.userId)}
                    />
                  ))}
                </div>
              </div>
            )}

            {subscribersWithConversations.length > 0 && (
              <div>
                <SectionLabel>Active chats</SectionLabel>
                <div className="space-y-0.5">
                  {subscribersWithConversations.map((subscriber) => (
                    <SubscriberItem
                      key={subscriber.userId}
                      subscriber={subscriber}
                      hasConversation
                      onClick={() => handleStartConversation(subscriber.userId)}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wide text-zinc-500">
      {children}
    </p>
  );
}

function SubscriberItem({
  subscriber,
  hasConversation,
  onClick,
}: {
  subscriber: SubscriberWithDetails;
  hasConversation: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/4"
    >
      {/* Avatar with VIP indicator */}
      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white/6">
        {subscriber.avatarUrl ? (
          <Image
            src={subscriber.avatarUrl}
            alt={subscriber.name}
            fill
            sizes="36px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-zinc-300">
            {subscriber.name.charAt(0)}
          </div>
        )}
        {subscriber.tier === "vip" && (
          <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-amber-400 text-zinc-950 ring-2 ring-zinc-950">
            <Crown className="h-3 w-3" />
          </span>
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">{subscriber.name}</p>
        <p className="truncate text-xs text-zinc-500">@{subscriber.username}</p>
      </div>

      {/* Affordance: pink icon = start a chat, chevron = open existing */}
      {!hasConversation ? (
        <MessageSquare className="h-4 w-4 shrink-0 text-pink-400/80" />
      ) : (
        <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-400" />
      )}
    </button>
  );
}