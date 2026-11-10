// app/dashboard/agency/applications/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { creatorApplication, user } from "@/db/schema";
import { desc, eq, ne, sql } from "drizzle-orm";
import { ApplicationsList } from "@/components/agency/ApplicationsList";

export default async function ApplicationsPage() {
  await requireRole("agency");

  // Get all pending applications
  const applications = await db.select({
    id: creatorApplication.id,
    user_id: creatorApplication.userId,
    user_name: user.name,
    user_email: user.email,
    display_name: creatorApplication.displayName,
    bio: creatorApplication.bio,
    why: creatorApplication.contentDescription,
    social_links: creatorApplication.socialLinks,
    content_type: creatorApplication.categories,
    expected_revenue: sql<string | null>`NULL`,
    status: sql<string>`CASE
      WHEN ${creatorApplication.status} IN ('submitted', 'under_review', 'more_info_required') THEN 'pending'
      ELSE ${creatorApplication.status}
    END`,
    created_at: creatorApplication.createdAt,
  }).from(creatorApplication)
    .innerJoin(user, eq(creatorApplication.userId, user.id))
    .where(ne(creatorApplication.status, "draft"))
    .orderBy(
      sql`CASE
        WHEN ${creatorApplication.status} IN ('submitted', 'under_review', 'more_info_required') THEN 1
        WHEN ${creatorApplication.status} = 'approved' THEN 2
        WHEN ${creatorApplication.status} = 'rejected' THEN 3
        ELSE 4
      END`,
      desc(creatorApplication.createdAt),
    );

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-900 via-black to-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-black text-white mb-2">
            📋 Creator Applications
          </h1>
          <p className="text-gray-400">
            Review and approve new creator applications
          </p>
        </div>

        <ApplicationsList applications={applications} />
      </div>
    </div>
  );
}

export const metadata = {
  title: "Creator Applications - FanVault Agency",
  description: "Review creator applications",
};