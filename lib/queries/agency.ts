// lib/queries/agency.ts
// Agency-level queries — SERVER ONLY
// Queries for agency managers to view their roster, commissions, and analytics

import { db } from "@/db";
import {
  user, creators, agencies, messages,  subscriptions, agencyCreators, notifications,  posts, tips,
  transactions, profiles,
} from "@/db/schema";
import { eq, desc, count, sum, and, gte, sql, inArray, isNull } from "drizzle-orm";
import type {
  AgencyCreatorRow, StatItem, AgencyCommissionRow,
} from "@/lib/types";

// ═══════════════════════════════════════════════════════════════════════════════
// AGENCY STATS
// ═══════════════════════════════════════════════════════════════════════════════

/** Get agency-level dashboard stats */
export async function getAgencyStats(agencyId: string): Promise<StatItem[]> {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Get agency commission rate (defaulting to 20% as no column exists yet)
  const commissionRate = 20 / 100;

  const [
    [{ totalRevenue }],
    [{ prevRevenue }],
    [{ creatorCount }],
    [{ subscriberCount }],
  ] = await Promise.all([
    // Total revenue from managed creators
    db.select({ totalRevenue: sum(creators.totalEarnings) })
      .from(creators)
      .where(eq(creators.agencyId, agencyId)),

    // Revenue 30 days ago
    db.select({ prevRevenue: sum(creators.totalEarnings) })
      .from(creators)
      .where(and(
        eq(creators.agencyId, agencyId),
        gte(creators.updatedAt, thirtyDaysAgo)
      )),

    // Number of managed creators
    db.select({ creatorCount: count() })
      .from(creators)
      .where(and(
        eq(creators.agencyId, agencyId),
        eq(creators.status, "active")
      )),

    // Total subscribers across all creators
    db.select({ subscriberCount: count() })
      .from(subscriptions)
      .innerJoin(creators, eq(subscriptions.creatorId, creators.id))
      .where(and(
        eq(creators.agencyId, agencyId),
        eq(subscriptions.status, "active")
      )),
  ]);

  const revenue = Number(totalRevenue ?? 0);
  const prev = Number(prevRevenue ?? 0);
  const growthPercent = prev > 0 ? (((revenue - prev) / prev) * 100).toFixed(1) : "0.0";
  const commission = revenue * commissionRate;

  return [
    {
      label: "Agency Revenue",
      value: `$${revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      change: `+${growthPercent}%`,
      up: Number(growthPercent) > 0,
    },
    {
      label: "Managed Creators",
      value: (creatorCount ?? 0).toString(),
      change: "+2",
      up: true,
    },
    {
      label: "Total Subscribers",
      value: (subscriberCount ?? 0).toLocaleString(),
      change: "+8.7%",
      up: true,
    },
    {
      label: "Commission Earned",
      value: `$${commission.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      change: `+${growthPercent}%`,
      up: Number(growthPercent) > 0,
    },
  ];
}

// ═══════════════════════════════════════════════════════════════════════════════
// CREATOR ROSTER
// ═══════════════════════════════════════════════════════════════════════════════

/** Get agency's managed creators with performance metrics */
export async function getAgencyCreators(
  agencyId: string,
  page = 1,
  pageSize = 20
): Promise<{ creators: AgencyCreatorRow[]; total: number }> {
  const offset = (page - 1) * pageSize;
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

  // Get agency commission rate (defaulting to 20% as no column exists yet)
  const commissionRate = 20 / 100;

  // Get creators with aggregated stats
  const rows = await db
    .select({
      creator: creators,
      user: user,
      profile: profiles,
      // Aggregate subscriber count
      activeSubscribers: sql<number>`
        (SELECT COUNT(*) FROM ${subscriptions}
         WHERE ${subscriptions.creatorId} = ${creators.id}
           AND ${subscriptions.status} = 'active')
      `.as("active_subscribers"),
      // Aggregate this month's revenue
      monthlyRevenue: sql<number>`
        (SELECT COALESCE(SUM(${tips.amount}), 0)
         FROM ${tips}
         WHERE ${tips.toCreatorId} = ${creators.id}
           AND ${tips.status} = 'completed'
           AND ${tips.createdAt} >= ${thirtyDaysAgo})
      `.as("monthly_revenue"),
    })
    .from(creators)
    .innerJoin(user, eq(creators.userId, user.id))
    .leftJoin(profiles, eq(user.id, profiles.id))
    .where(and(
      eq(creators.agencyId, agencyId),
      eq(creators.status, "active")
    ))
    .orderBy(desc(creators.totalEarnings))
    .limit(pageSize)
    .offset(offset);

  const [{ count: total }] = await db
    .select({ count: count() })
    .from(creators)
    .where(and(
      eq(creators.agencyId, agencyId),
      eq(creators.status, "active")
    ));

  const mapped: AgencyCreatorRow[] = rows.map(r => {
    const totalEarnings = Number(r.creator.totalEarnings);
    const monthlyRev = Number(r.monthlyRevenue ?? 0);
    const commission = totalEarnings * commissionRate;

    return {
      id: r.creator.id,
      userId: r.creator.userId,
      status: r.creator.status,
      subscriberCount: r.activeSubscribers ?? 0,
      totalEarnings: totalEarnings.toFixed(2),
      monthlyRevenue: monthlyRev.toFixed(2),
      growthPercent: 12, // TODO: Calculate actual growth
      commissionEarned: commission.toFixed(2),
      user: {
        name: r.user.name,
        email: r.user.email,
        username: r.profile?.username ?? r.user.email.split("@")[0],
        avatarUrl: r.profile?.avatarUrl ?? r.user.image ?? null,
      },
    };
  });

  return { creators: mapped, total: total ?? 0 };
}

/** Get single creator details (if managed by this agency) */
export async function getAgencyCreatorDetails(
  agencyId: string,
  creatorId: string
) {
  const [creator] = await db
    .select({
      creator: creators,
      user: user,
      profile: profiles,
    })
    .from(creators)
    .innerJoin(user, eq(creators.userId, user.id))
    .leftJoin(profiles, eq(user.id, profiles.id))
    .where(and(
      eq(creators.id, creatorId),
      eq(creators.agencyId, agencyId)
    ))
    .limit(1);

  if (!creator) return null;

  // Get detailed stats
  const [
    [{ count: postCount }],
    [{ count: subCount }],
    [{ total: tipTotal }],
    [{ total: monthlyRevenue }],
  ] = await Promise.all([
    db.select({ count: count() })
      .from(posts)
      .where(eq(posts.creatorId, creatorId)),

    db.select({ count: count() })
      .from(subscriptions)
      .where(and(
        eq(subscriptions.creatorId, creatorId),
        eq(subscriptions.status, "active")
      )),

    db.select({ total: sum(tips.amount) })
      .from(tips)
      .where(and(
        eq(tips.toCreatorId, creatorId),
        eq(tips.status, "completed")
      )),

    db.select({ total: sum(tips.amount) })
      .from(tips)
      .where(and(
        eq(tips.toCreatorId, creatorId),
        eq(tips.status, "completed"),
        gte(tips.createdAt, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
      )),
  ]);

  return {
    ...creator.creator,
    user: {
      ...creator.user,
      username: creator.profile?.username ?? creator.user.email.split("@")[0],
      avatarUrl: creator.profile?.avatarUrl ?? creator.user.image,
    },
    stats: {
      postCount: postCount ?? 0,
      activeSubscribers: subCount ?? 0,
      totalTips: Number(tipTotal ?? 0),
      monthlyRevenue: Number(monthlyRevenue ?? 0),
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMMISSION TRACKING
// ═══════════════════════════════════════════════════════════════════════════════

/** Get commission breakdown by creator */
export async function getCommissionBreakdown(
  agencyId: string
): Promise<AgencyCommissionRow[]> {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  // Get agency commission rate (defaulting to 20% as no column exists yet)
  const commissionRate = 20 / 100;

  const rows = await db
    .select({
      creator: creators,
      user: user,
      profile: profiles,
      monthlyRevenue: sql<number>`
        (SELECT COALESCE(SUM(amount), 0) FROM ${transactions}
         WHERE user_id IN (
           SELECT user_id FROM ${subscriptions}
           WHERE creator_id = ${creators.id}
             AND status = 'active'
         )
         AND created_at >= ${thirtyDaysAgo})
      `.as("monthly_revenue"),
    })
    .from(creators)
    .innerJoin(user, eq(creators.userId, user.id))
    .leftJoin(profiles, eq(user.id, profiles.id))
    .where(eq(creators.agencyId, agencyId));

  return rows.map(r => {
    const revenue = Number(r.monthlyRevenue ?? 0);
    const commission = revenue * commissionRate;

    return {
      creatorId: r.creator.id,
      creatorName: r.user.name,
      creatorUsername: r.profile?.username ?? r.user.email.split("@")[0],
      monthlyRevenue: revenue.toFixed(2),
      commissionRate: (commissionRate * 100).toFixed(0),
      commissionEarned: commission.toFixed(2),
    };
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// ANALYTICS
// ═══════════════════════════════════════════════════════════════════════════════

/** Get revenue trend over time for agency's creators */
export async function getAgencyRevenueChart(
  agencyId: string,
  period: "week" | "month" | "year" = "month"
) {
  const dateFormat = period === "year" ? "%Y-%m" : "%Y-%m-%d";
  const cutoff = new Date();
  if (period === "week") cutoff.setDate(cutoff.getDate() - 7);
  else if (period === "month") cutoff.setDate(cutoff.getDate() - 30);
  else cutoff.setFullYear(cutoff.getFullYear() - 1);

  const rows = await db.all<{ date: string; total: string | number }>(sql`
    SELECT 
      strftime(${dateFormat}, created_at / 1000, 'unixepoch') as date,
      SUM(amount) as total
    FROM ${transactions}
    WHERE user_id IN (
      SELECT user_id FROM ${subscriptions}
      WHERE creator_id IN (
        SELECT id FROM ${creators}
        WHERE agency_id = ${agencyId}
      )
    )
    AND created_at >= ${cutoff.getTime()}
    GROUP BY 1
    ORDER BY 1 ASC
  `);

  return rows.map(r => ({
    date: r.date,
    revenue: Number(r.total),
  }));
}

/** Get top performing creators this month */
export async function getTopPerformers(agencyId: string, limit = 5) {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const rows = await db
    .select({
      creator: creators,
      user: user,
      profile: profiles,
      monthlyRevenue: sql<string>`
        (SELECT COALESCE(SUM(${tips.amount}), 0)
         FROM ${tips}
         WHERE ${tips.toCreatorId} = ${creators.id}
           AND ${tips.status} = 'completed'
           AND ${tips.createdAt} >= ${thirtyDaysAgo})
      `.as("monthly_revenue"),
      subscriberGrowth: sql<number>`
        (SELECT COUNT(*) FROM ${subscriptions}
         WHERE ${subscriptions.creatorId} = ${creators.id}
           AND ${subscriptions.status} = 'active'
           AND ${subscriptions.createdAt} >= ${thirtyDaysAgo})
      `.as("subscriber_growth"),
    })
    .from(creators)
    .innerJoin(user, eq(creators.userId, user.id))
    .leftJoin(profiles, eq(user.id, profiles.id))
    .where(eq(creators.agencyId, agencyId))
    .orderBy(desc(sql`monthly_revenue`))
    .limit(limit);

  return rows.map(r => ({
    creatorId: r.creator.id,
    name: r.user.name,
    username: r.profile?.username ?? r.user.email.split("@")[0],
    avatarUrl: r.profile?.avatarUrl ?? r.user.image,
    monthlyRevenue: Number(r.monthlyRevenue ?? 0),
    subscriberGrowth: r.subscriberGrowth ?? 0,
  }));
}


export async function getAgencyDashboardData(userId: string) {
  // Get agency
  const [agency] = await db
    .select()
    .from(agencies)
    .where(eq(agencies.userId, userId))
    .limit(1);

  if (!agency) {
    throw new Error("Agency not found");
  }

  // Get all creators managed by agency with stats
const agencyCreatorsData = await db.all<{
  creator_id: string;
  creator_user_id: string;
  creator_name: string;
  username: string;
  avatar_url: string | null;
  is_verified: boolean;
  subscriber_count: number;
  post_count: number;
  standard_price: string;
  vip_price: string;
  total_revenue: string;
  active_subscribers: number;
  unread_messages: number;   // ← add this
}>(sql`
  SELECT 
    c.id as creator_id,
    c.user_id as creator_user_id,
    u.name as creator_name,
    COALESCE(p.username, substr(u.email, 1, instr(u.email, '@') - 1)) as username,
    p.avatar_url,
    c.is_verified,
    c.subscriber_count,
    c.post_count,
    c.standard_price,
    c.vip_price,
    COALESCE(SUM(s.price_at_subscription), 0) as total_revenue,
    COUNT(DISTINCT CASE WHEN s.status = 'active' THEN s.id END) as active_subscribers,
    -- Unread messages sent TO this creator's userId
    (
      SELECT COUNT(*)
      FROM messages m
      WHERE m.to_user_id = c.user_id
        AND m.is_read = false
    ) as unread_messages
  FROM ${agencyCreators} ac
  JOIN ${creators} c ON ac.creator_id = c.id
  JOIN ${user} u ON c.user_id = u.id
  LEFT JOIN ${profiles} p ON u.id = p.id
  LEFT JOIN ${subscriptions} s ON c.id = s.creator_id
  WHERE ac.agency_id = ${agency.id}
    AND ac.archived_at IS NULL
  GROUP BY c.id, c.user_id, u.name, p.username, u.email, p.avatar_url, c.is_verified, 
           c.subscriber_count, c.post_count, c.standard_price, c.vip_price
  ORDER BY c.subscriber_count DESC
`);

  // Get agency-wide stats - ✅ FIXED: Access .rows[0] instead of destructuring
  const statsResult = await db.all<{
    total_creators: number;
    total_subscribers: number;
    total_revenue: string;
    total_posts: number;
    highest_monthly_revenue: string;
    avg_monthly_revenue: string;
    total_users: number;
    conversion_rate: string;
  }>(sql`
    SELECT 
      COUNT(DISTINCT c.id) as total_creators,
      COUNT(DISTINCT CASE WHEN s.status = 'active' THEN s.id END) as total_subscribers,
      COALESCE(SUM(s.price_at_subscription), 0) as total_revenue,
      COALESCE(SUM(c.post_count), 0) as total_posts,
      -- Highest monthly revenue from subscriptions
      COALESCE((
        SELECT MAX(monthly_rev)
        FROM (
          SELECT SUM(s.price_at_subscription) as monthly_rev
          FROM ${subscriptions} s
          JOIN ${creators} c2 ON s.creator_id = c2.id
          JOIN ${agencyCreators} ac2 ON c2.id = ac2.creator_id
          WHERE ac2.agency_id = ${agency.id}
            AND ac2.archived_at IS NULL
            AND s.status = 'active'
          GROUP BY strftime('%Y-%m', s.current_period_start / 1000, 'unixepoch')
        )
      ), 0) as highest_monthly_revenue,
      -- Average monthly revenue from subscriptions
      COALESCE((
        SELECT AVG(monthly_rev)
        FROM (
          SELECT SUM(s.price_at_subscription) as monthly_rev
          FROM ${subscriptions} s
          JOIN ${creators} c2 ON s.creator_id = c2.id
          JOIN ${agencyCreators} ac2 ON c2.id = ac2.creator_id
          WHERE ac2.agency_id = ${agency.id}
            AND ac2.archived_at IS NULL
            AND s.status = 'active'
          GROUP BY strftime('%Y-%m', s.current_period_start / 1000, 'unixepoch')
        )
      ), 0) as avg_monthly_revenue,
      -- Total unique users in the system
      (SELECT COUNT(*) FROM ${user}) as total_users,
      -- Conversion rate: (unique subscribers / total users) * 100
      CASE 
        WHEN (SELECT COUNT(*) FROM ${user}) > 0 
        THEN ROUND((COUNT(DISTINCT s.user_id) * 100.0 / (SELECT COUNT(*) FROM ${user})), 2)
        ELSE 0 
      END as conversion_rate
    FROM ${agencyCreators} ac
    JOIN ${creators} c ON ac.creator_id = c.id
    LEFT JOIN ${subscriptions} s ON c.id = s.creator_id
    WHERE ac.agency_id = ${agency.id}
      AND ac.archived_at IS NULL
  `);

  const stats = statsResult[0];

  return {
    agency,
    creators: agencyCreatorsData,
    stats,
  };
}


export async function getCreatorFullStats(creatorId: string) {
  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;

  // Revenue stats
  const revenueStats = await db.all<{
    total_revenue: string | number;
    monthly_revenue: string | number;
    weekly_revenue: string | number;
  }>(sql`
    SELECT 
      COALESCE(SUM(price_at_subscription), 0) as total_revenue,
      COALESCE(SUM(CASE 
        WHEN current_period_start >= ${thirtyDaysAgo}
        THEN price_at_subscription
        ELSE 0 
      END), 0) as monthly_revenue,
      COALESCE(SUM(CASE 
        WHEN current_period_start >= ${sevenDaysAgo}
        THEN price_at_subscription
        ELSE 0 
      END), 0) as weekly_revenue
    FROM ${subscriptions}
    WHERE creator_id = ${creatorId}
  `);

  // Subscriber stats
  const subscriberStats = await db.all<{
    total_subscribers: number;
    active_subscribers: number;
    new_this_month: number;
    churn_this_month: number;
  }>(sql`
    SELECT 
      COUNT(*) as total_subscribers,
      COUNT(CASE WHEN status = 'active' THEN 1 END) as active_subscribers,
      COUNT(CASE WHEN status = 'active' AND created_at >= ${thirtyDaysAgo} THEN 1 END) as new_this_month,
      COUNT(CASE WHEN status = 'cancelled' AND updated_at >= ${thirtyDaysAgo} THEN 1 END) as churn_this_month
    FROM ${subscriptions}
    WHERE creator_id = ${creatorId}
  `);

  // Post stats
  const postStats = await db.all<{
    total_posts: number;
    this_month: number;
    total_likes: number;
    total_comments: number;
    avg_engagement: string;
  }>(sql`
    SELECT 
      COUNT(*) as total_posts,
      COUNT(CASE WHEN created_at >= ${thirtyDaysAgo} THEN 1 END) as this_month,
      COALESCE(SUM(like_count), 0) as total_likes,
      COALESCE(SUM(comment_count), 0) as total_comments,
      CASE 
        WHEN COUNT(*) > 0 
        THEN (COALESCE(SUM(like_count), 0) + COALESCE(SUM(comment_count), 0)) * 1.0 / COUNT(*)
        ELSE 0 
      END as avg_engagement
    FROM ${posts}
    WHERE creator_id = ${creatorId} AND status = 'published'
  `);

  // Message stats
  const messageStats = await db.all<{
    total_messages: number;
    this_week: number;
    unread_count: number;
  }>(sql`
    SELECT 
      COUNT(*) as total_messages,
      COUNT(CASE WHEN created_at >= ${sevenDaysAgo} THEN 1 END) as this_week,
      COUNT(CASE WHEN is_read = false THEN 1 END) as unread_count
    FROM ${messages}
    WHERE from_user_id IN (
      SELECT user_id FROM ${creators} WHERE id = ${creatorId}
    )
  `);

  return {
    revenue: revenueStats[0],
    subscribers: subscriberStats[0],
    posts: postStats[0],
    messages: messageStats[0],
  };
}

// Add this to lib/queries/agency.ts



/**
 * Returns notifications from all creators managed by this agency.
 * Types included: new_like, new_comment, new_message, new_subscriber,
 *                 new_tip, gift_received — anything that happened to
 *                 a creator the agency manages.
 */
export async function getAgencyNotifications(
  agencyId: string,
  limit = 50,
  cursor?: string
): Promise<{
  notifications: Array<{
    id: string;
    creatorName: string;
    creatorAvatar: string | null;
    creatorUsername: string;
    type: string;
    title: string;
    body: string;
    icon: string;
    isRead: boolean;
    actionUrl: string | null;
    createdAt: string;
  }>;
  unreadCount: number;
}> {
  // Get all creator userIds managed by this agency
  const managedCreators = await db
    .select({
      creatorUserId: creators.userId,
      creatorName:   user.name,
      creatorAvatar: profiles.avatarUrl,
      username:      profiles.username,
    })
    .from(agencyCreators)
    .innerJoin(creators, eq(creators.id,    agencyCreators.creatorId))
    .innerJoin(user,     eq(user.id,         creators.userId))
    .leftJoin(profiles,  eq(profiles.id,     creators.userId))
    .where(and(
      eq(agencyCreators.agencyId, agencyId),
      isNull(agencyCreators.archivedAt),
    ));

  if (managedCreators.length === 0) {
    return { notifications: [], unreadCount: 0 };
  }

  const creatorUserIds = managedCreators.map((c) => c.creatorUserId);

  // Build a lookup map creatorUserId → display info
  const creatorMap = Object.fromEntries(
    managedCreators.map((c) => [c.creatorUserId, c])
  );

  // Fetch notifications belonging to any of the managed creator userIds
  const rows = await db.query.notifications.findMany({
    where: (t, { and, inArray, lt }) =>
      cursor
        ? and(
            inArray(t.userId, creatorUserIds),
            lt(t.createdAt, new Date(cursor))
          )
        : inArray(t.userId, creatorUserIds),
    orderBy: [desc(notifications.createdAt)],
    limit,
  });

  // Unread count across all managed creators - optimized query
  const [unreadResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(notifications)
    .where(
      and(
        inArray(notifications.userId, creatorUserIds),
        eq(notifications.isRead, false)
      )
    );

  return {
    unreadCount: unreadResult?.count ?? 0,
    notifications: rows.map((n) => {
      const creator = creatorMap[n.userId];
      return {
        id:              n.id,
        creatorName:     creator?.creatorName  ?? "Unknown Creator",
        creatorAvatar:   creator?.creatorAvatar ?? null,
        creatorUsername: creator?.username      ?? "",
        type:            n.type,
        title:           n.title,
        body:            n.body,
        icon:            n.icon,
        isRead:          n.isRead,
        actionUrl:       n.actionUrl ?? null,
        createdAt:       n.createdAt.toISOString(),
      };
    }),
  };
}