// app/dashboard/creator/overview/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { getCreatorByUserId } from "@/lib/queries/creator";
import { getCreatorOverviewStats } from "@/lib/queries/creator-overview";
import { CreatorOverviewDashboard } from "@/components/creator/CreatorOverviewDashboard";
import { PageHeader } from "@/components/creator/UI";
import { redirect } from "next/navigation";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { agencies, agencyCreators } from "@/db/schema";
import { CreatorAgencyRestore } from "@/components/creator/CreatorAgencyRestore";

export default async function CreatorOverviewPage() {
  const { user } = await requireRole("creator");
  const creator = await getCreatorByUserId(user.id);
  if (!creator) redirect("/onboarding/creator");

  const archivedAgencyQuery = db
    .select({ agencyId: agencies.id, name: agencies.name })
    .from(agencyCreators)
    .innerJoin(agencies, eq(agencies.id, agencyCreators.agencyId))
    .where(and(
      eq(agencyCreators.creatorId, creator.id),
      isNotNull(agencyCreators.archivedAt),
    ));
  const [stats, archivedAgency] = await Promise.all([
    getCreatorOverviewStats(creator.id),
    archivedAgencyQuery,
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <PageHeader title="Overview" description="Your performance at a glance." />
        {archivedAgency.map((agency) => (
          <CreatorAgencyRestore
            key={agency.agencyId}
            agencyId={agency.agencyId}
            agencyName={agency.name}
          />
        ))}
        <CreatorOverviewDashboard creatorId={creator.id} stats={stats} />
      </div>
    </div>
  );
}

export const metadata = {
  title: "Overview - FanVault Creator",
  description: "Creator dashboard overview",
};