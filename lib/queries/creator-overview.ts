// lib/queries/creator-overview.ts
import { db } from "@/db";
import { creatorGoals, scheduledPosts } from "@/db/schema";
import { and, asc, desc, eq, inArray, sql, gte } from "drizzle-orm";

export async function getCreatorOverviewStats(creatorId: string) {
  // Get basic stats
  const basicStats = await db.all<{
    total_subscribers: number;
    vip_subscribers: number;
    standard_subscribers: number;
    total_posts: number;
    total_revenue: string | number;
    avg_post_likes: string | number;
  }>(sql`
    SELECT 
      COUNT(DISTINCT CASE WHEN s.status = 'active' THEN s.id END) as total_subscribers,
      COUNT(DISTINCT CASE WHEN s.tier = 'vip' AND s.status = 'active' THEN s.id END) as vip_subscribers,
      COUNT(DISTINCT CASE WHEN s.tier = 'standard' AND s.status = 'active' THEN s.id END) as standard_subscribers,
      (SELECT COUNT(*) FROM posts WHERE creator_id = ${creatorId}) as total_posts,
      COALESCE(SUM(s.price_at_subscription), 0) as total_revenue,
      COALESCE(AVG(p.like_count), 0) as avg_post_likes
    FROM subscriptions s
    LEFT JOIN posts p ON p.creator_id = ${creatorId}
    WHERE s.creator_id = ${creatorId}
      AND s.status = 'active'
  `);

  // Get subscriber growth (last 30 days)
  const growthData = await db.all<{
    date: string;
    new_subs: number;
    cancellations: number;
  }>(sql`
    SELECT 
      DATE(created_at / 1000, 'unixepoch') as date,
      COUNT(CASE WHEN status = 'active' THEN 1 END) as new_subs,
      0 as cancellations
    FROM subscriptions
    WHERE creator_id = ${creatorId}
      AND created_at >= ${Date.now() - 30 * 24 * 60 * 60 * 1000}
    GROUP BY DATE(created_at / 1000, 'unixepoch')
    ORDER BY date DESC
  `);

  // Get retention rate
  const retentionData = await db.all<{
    avg_subscription_days: number;
    total_cancelled: number;
    cancellation_rate: string | number;
  }>(sql`
    SELECT 
      COALESCE(ROUND(AVG((cancelled_at - created_at) / 86400000.0)), 0) as avg_subscription_days,
      COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as total_cancelled,
      CASE 
        WHEN COUNT(*) > 0 THEN COUNT(CASE WHEN status = 'cancelled' THEN 1 END) * 100.0 / COUNT(*)
        ELSE 0
      END as cancellation_rate
    FROM subscriptions
    WHERE creator_id = ${creatorId}
  `);

  // Get goals
  const goals = await db.select().from(creatorGoals)
    .where(eq(creatorGoals.creatorId, creatorId))
    .orderBy(asc(creatorGoals.isCompleted), desc(creatorGoals.createdAt))
    .limit(10);

  // Get upcoming scheduled posts
  const scheduled = await db.select({
    id: scheduledPosts.id,
    title: scheduledPosts.title,
    media_type: scheduledPosts.mediaType,
    scheduled_for: scheduledPosts.scheduledFor,
    status: scheduledPosts.status,
  }).from(scheduledPosts)
    .where(and(
      eq(scheduledPosts.creatorId, creatorId),
      inArray(scheduledPosts.status, ["draft", "scheduled"]),
      gte(scheduledPosts.scheduledFor, new Date()),
    ))
    .orderBy(asc(scheduledPosts.scheduledFor))
    .limit(10);

  return {
    basicStats: basicStats[0] ?? {
      total_subscribers: 0,
      vip_subscribers: 0,
      standard_subscribers: 0,
      total_posts: 0,
      total_revenue: 0,
      avg_post_likes: 0,
    },
    growth: growthData,
    retention: retentionData[0] ?? {
      avg_subscription_days: 0,
      total_cancelled: 0,
      cancellation_rate: 0,
    },
    goals,
    scheduledPosts: scheduled.map((post) => ({
      ...post,
      scheduled_for: post.scheduled_for.toISOString(),
    })),
  };
}