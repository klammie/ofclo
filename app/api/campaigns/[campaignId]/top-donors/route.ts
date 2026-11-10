// app/api/campaigns/[campaignId]/top-donors/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { campaignDonations, user, profiles } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ campaignId: string }> }
) {
  try {
    const { campaignId } = await params;

    const topDonors = await db.select({
      user_id: campaignDonations.userId,
      user_name: user.name,
      avatar_url: profiles.avatarUrl,
      total_amount: sql<number | string>`SUM(${campaignDonations.amount})`,
      donation_count: sql<number>`COUNT(*)`,
      is_anonymous: sql<boolean>`MAX(${campaignDonations.isAnonymous})`,
    }).from(campaignDonations)
      .innerJoin(user, eq(campaignDonations.userId, user.id))
      .leftJoin(profiles, eq(user.id, profiles.id))
      .where(eq(campaignDonations.campaignId, campaignId))
      .groupBy(campaignDonations.userId, user.name, profiles.avatarUrl)
      .orderBy(desc(sql`SUM(${campaignDonations.amount})`))
      .limit(10);

    return NextResponse.json({
      topDonors: topDonors.map((row) => ({
        ...row,
        total_amount: String(row.total_amount),
        donation_count: Number(row.donation_count),
        is_anonymous: Boolean(row.is_anonymous),
      })),
    });
  } catch (err) {
    console.error("[Top Donors] Error:", err);
    return NextResponse.json(
      { error: "Failed to fetch top donors" },
      { status: 500 }
    );
  }
}