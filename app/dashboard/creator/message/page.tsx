// app/dashboard/creator/messages/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { getUserConversations, getTotalUnreadCount } from "@/lib/queries/message";
import { getCreatorByUserId, getCreatorSubscribers } from "@/lib/queries/creator";
import { ConversationList } from "@/components/messages/ConversationList";
import { SubscriberQuickList } from "@/components/messages/SubscriberQuickList";
import { PageHeader, Panel } from "@/components/creator/UI";
import { redirect } from "next/navigation";

export default async function CreatorMessagesPage() {
  const { user } = await requireRole("creator");
  const creator = await getCreatorByUserId(user.id);
  if (!creator) redirect("/onboarding/creator");

  // Parallel fetches
  const [conversations, unreadCount, { subscribers }] = await Promise.all([
    getUserConversations(user.id),
    getTotalUnreadCount(user.id),
    getCreatorSubscribers(creator.id, 1, 50),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <PageHeader
          title="Messages"
          description={
            unreadCount > 0
              ? `${unreadCount} unread message${unreadCount === 1 ? "" : "s"} from subscribers.`
              : "Chat with your subscribers."
          }
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Panel className="h-[calc(100dvh-16rem)] min-h-105 lg:col-span-2">
            <ConversationList conversations={conversations} currentUserId={user.id} />
          </Panel>
          <Panel className="h-[calc(100dvh-16rem)] min-h-105">
            <SubscriberQuickList subscribers={subscribers} conversations={conversations} />
          </Panel>
        </div>
      </div>
    </div>
  );
}

export const metadata = {
  title: "Messages - FanVault Creator",
  description: "Chat with your subscribers",
};