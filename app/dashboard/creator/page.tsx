// app/dashboard/creator/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { getCreatorByUserId, getCreatorStats } from "@/lib/queries/creator";
import { getTotalUnreadCount, getUserConversations } from "@/lib/queries/message";
import { db } from "@/db";
import { user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  Bot, Calendar, ChevronRight, DollarSign,
  MessageSquare, PenSquare, Target, Users,
} from "lucide-react";
import { ImpersonationBanner } from "@/components/agency/ImpersonationBanner";
import { PageHeader, StatCard } from "@/components/creator/UI";
import { CreatorMessagesPanel } from "@/components/creator/CreatorMessagesPanel";

type QuickAction = {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  badge?: number;
};

export default async function CreatorDashboardPage() {
  const { user: currentUser, isImpersonating, originalUserId } = await requireRole("creator");
  const creator = await getCreatorByUserId(currentUser.id);
  if (!creator) redirect("/onboarding/creator");

  // Parallel fetches
  const [stats, unreadCount, conversations, originalUserInfo] = await Promise.all([
    getCreatorStats(creator.id),
    getTotalUnreadCount(currentUser.id),
    getUserConversations(currentUser.id),
    isImpersonating && originalUserId
      ? db.select().from(user).where(eq(user.id, originalUserId)).limit(1).then((r) => r[0] ?? null)
      : Promise.resolve(null),
  ]);

  const totalSubscribers = stats.find((s) => s.label === "Subscribers")?.value ?? "0";
  const monthlyRevenue = stats.find((s) => s.label === "Monthly Revenue")?.value ?? "$0";

  const quickActions: QuickAction[] = [
    { href: "/dashboard/creator/posts/create", icon: PenSquare, title: "Create post", description: "Share new content with your audience" },
    { href: "/dashboard/creator/messages", icon: MessageSquare, title: "Messages", description: "Chat with your subscribers", badge: unreadCount || undefined },
    { href: "/dashboard/creator/subscribers", icon: Users, title: "Subscribers", description: `${creator.subscriberCount} total subscribers` },
    { href: "/dashboard/creator/auto-messages", icon: Bot, title: "Auto messages", description: "Set up automated messaging" },
    { href: "/dashboard/creator/campaigns", icon: Target, title: "Campaigns", description: "Track your fundraising goals" },
    { href: "/dashboard/creator/posts/scheduled", icon: Calendar, title: "Scheduled posts", description: "Review upcoming content" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-8">
        {isImpersonating && originalUserInfo && (
          <ImpersonationBanner
            currentUserName={currentUser.name}
            originalUserName={originalUserInfo.name}
          />
        )}

        <PageHeader
          title={`Welcome back, ${(currentUser.name ?? "Creator").split(" ")[0]}`}
          description="Here's what's happening with your page today."
        />

        {/* At-a-glance metrics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard icon={Users} label="Total subscribers" value={totalSubscribers} />
          <StatCard icon={DollarSign} label="Monthly revenue" value={monthlyRevenue} />
          <StatCard
            icon={MessageSquare}
            label="Unread messages"
            value={unreadCount}
            sub={unreadCount > 0 ? "Needs your attention" : "All caught up"}
          />
        </div>

        {/* Quick actions */}
        <section>
          <h2 className="mb-3 text-sm font-medium text-zinc-400">Quick actions</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {quickActions.map(({ href, icon: Icon, title, description, badge }) => (
              <Link
                key={href}
                href={href}
                className="group flex items-center gap-4 rounded-xl border border-white/6 bg-zinc-900/60 p-4 transition-colors hover:border-pink-500/40 hover:bg-zinc-900"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white/4 text-zinc-300 transition-colors group-hover:bg-pink-500/15 group-hover:text-pink-400">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{title}</span>
                    {badge ? (
                      <span className="rounded-full bg-pink-500/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-pink-400">
                        {badge}
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-zinc-500">{description}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-400" />
              </Link>
            ))}
          </div>
        </section>

        <CreatorMessagesPanel conversations={conversations} />
      </div>
    </div>
  );
}

export const metadata = {
  title: "Creator Dashboard - FanVault",
  description: "Manage your creator account",
};