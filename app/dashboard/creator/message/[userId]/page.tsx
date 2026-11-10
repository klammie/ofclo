// app/dashboard/creator/messages/[userId]/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { getMessageHistory } from "@/lib/queries/message";
import { getCreatorByUserId } from "@/lib/queries/creator";
import { db } from "@/db";
import { user, profiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ChatWindow } from "@/components/messages/ChatWindow";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function CreatorChatPage({
  params,
}: {
  params: Promise<{ userId: string }>; // Next 15: params are async too
}) {
  const session = await requireRole("creator");
  const creator = await getCreatorByUserId(session.user.id);
  if (!creator) redirect("/onboarding/creator");

  const { userId: otherUserId } = await params;

  // Parallel fetches
  const [[subscriber], messageHistory] = await Promise.all([
    db
      .select({ user: user, profile: profiles })
      .from(user)
      .leftJoin(profiles, eq(user.id, profiles.id))
      .where(eq(user.id, otherUserId))
      .limit(1),
    getMessageHistory(session.user.id, otherUserId, 50),
  ]);

  if (!subscriber) redirect("/dashboard/creator/message");

  const formattedMessages = messageHistory.map((m) => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
  }));

  const subscriberData = {
    id: subscriber.user.id,
    name: subscriber.user.name,
    username: subscriber.profile?.username || subscriber.user.email.split("@")[0],
    avatarUrl: subscriber.profile?.avatarUrl || subscriber.user.image || null,
  };

  return (
    <div className="flex h-dvh flex-col">
      {/* Chat header with subscriber identity */}
      <header className="flex items-center gap-3 border-b border-white/6 px-4 py-3">
        <Link
          href="/dashboard/creator/message"
          aria-label="Back to messages"
          className="grid h-9 w-9 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-white/6 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        {subscriberData.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={subscriberData.avatarUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
        ) : (
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white/6 text-sm font-semibold text-zinc-300">
            {subscriberData.name?.charAt(0)?.toUpperCase() ?? "?"}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{subscriberData.name}</p>
          <p className="truncate text-xs text-zinc-500">@{subscriberData.username}</p>
        </div>
      </header>

      {/* ChatWindow root should be h-full to fill this flex region */}
      <div className="min-h-0 flex-1">
        <ChatWindow
          otherUser={subscriberData}
          initialMessages={formattedMessages}
          currentUserId={session.user.id}
          isCreator
        />
      </div>
    </div>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const [subscriber] = await db
    .select({ name: user.name })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  return {
    title: subscriber ? `Chat with ${subscriber.name} · FanVault` : "Chat · FanVault",
  };
}