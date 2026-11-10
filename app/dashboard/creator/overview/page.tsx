// app/dashboard/creator/overview/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { getCreatorByUserId } from "@/lib/queries/creator";
import { getCreatorOverviewStats } from "@/lib/queries/creator-overview";
import { CreatorOverviewDashboard } from "@/components/creator/CreatorOverviewDashboard";
import { PageHeader } from "@/components/creator/UI";
import { redirect } from "next/navigation";

export default async function CreatorOverviewPage() {
  const { user } = await requireRole("creator");
  const creator = await getCreatorByUserId(user.id);
  if (!creator) redirect("/onboarding/creator");

  const stats = await getCreatorOverviewStats(creator.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <PageHeader title="Overview" description="Your performance at a glance." />
        <CreatorOverviewDashboard creatorId={creator.id} stats={stats} />
      </div>
    </div>
  );
}

export const metadata = {
  title: "Overview - FanVault Creator",
  description: "Creator dashboard overview",
};