// app/dashboard/agency/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { getAgencyDashboardData } from "@/lib/queries/agency";
import { AgencyDashboard } from "@/components/agency/AgencyDashboard";

// Debug logging removed: errors already propagate to the nearest error.tsx
// boundary in the App Router, so the try/catch/rethrow was pure noise.
export default async function AgencyDashboardPage() {
  const { user } = await requireRole("agency");
  const data = await getAgencyDashboardData(user.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <AgencyDashboard data={data} />
    </div>
  );
}

export const metadata = {
  title: "Agency Dashboard - FanVault",
  description: "Manage your creators",
};