// app/dashboard/creator/subscribers/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { getCreatorByUserId, getCreatorSubscribers, getCreatorStats } from "@/lib/queries/creator";
import { SubscribersList } from "@/components/creator/SubscribersList";
import { PageHeader, Panel, StatCard } from "@/components/creator/UI";
import { redirect } from "next/navigation";
import { Crown, DollarSign, UserCheck, Users } from "lucide-react";

export default async function CreatorSubscribersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; tier?: string }>;
}) {
  const { user } = await requireRole("creator");
  const creator = await getCreatorByUserId(user.id);
  if (!creator) redirect("/onboarding/creator");

  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const tierFilter = params.tier as "all" | "standard" | "vip" | undefined;

  // Parallel fetches
  const [{ subscribers, total }, stats] = await Promise.all([
    getCreatorSubscribers(creator.id, page, 20, tierFilter),
    getCreatorStats(creator.id),
  ]);

  // NOTE: these are scoped to the current page of results.
  // For accurate totals, extend getCreatorStats to return per-tier counts.
  const standardCount = subscribers.filter((s) => s.tier === "standard").length;
  const vipCount = subscribers.filter((s) => s.tier === "vip").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <PageHeader
          title="Subscribers"
          description="Manage your subscribers and view their details."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={Users}
            label="Total subscribers"
            value={stats.find((s) => s.label === "Subscribers")?.value ?? "0"}
          />
          <StatCard icon={UserCheck} label="Standard tier" value={standardCount} sub="on this page" />
          <StatCard icon={Crown} label="VIP tier" value={vipCount} sub="on this page" />
          <StatCard
            icon={DollarSign}
            label="Monthly revenue"
            value={stats.find((s) => s.label === "Monthly Revenue")?.value ?? "$0"}
          />
        </div>

        <Panel>
          <SubscribersList
            subscribers={subscribers}
            total={total}
            currentPage={page}
            currentFilter={tierFilter ?? "all"}
          />
        </Panel>
      </div>
    </div>
  );
}

export const metadata = {
  title: "My Subscribers - FanVault Creator",
  description: "Manage your subscribers",
};