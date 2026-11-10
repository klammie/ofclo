import { db } from "@/db";
import {
  creators,
  fanPassSeasons,
  fanPassVipMembers,
  messages,
  subscriptions,
} from "@/db/schema";
import { and, desc, eq, gt, gte, isNull, lt, or, sql } from "drizzle-orm";
import { awardXp } from "@/lib/fan-pass.service";

export type CreatorRarity = "common" | "rare" | "epic" | "legendary";

export interface CreatorDmAccess {
  limited: true;
  rarity: CreatorRarity;
  limit: number;
  sentToday: number;
  remaining: number;
}

export interface CreatorMessageXpReward {
  amount: number;
  reason: "fan_pass_vip" | "creator_subscription";
  seasonId: number | null;
}

const DAILY_MESSAGE_LIMITS: Record<CreatorRarity, number> = {
  common: 10,
  rare: 8,
  epic: 5,
  legendary: 0,
};

export async function getCreatorMessageXpReward(
  senderUserId: string,
  creatorUserId: string,
): Promise<CreatorMessageXpReward | null> {
  const creator = await db.query.creators.findFirst({
    where: eq(creators.userId, creatorUserId),
    columns: { id: true },
  });
  if (!creator) return null;

  const now = new Date();
  const [subscription, activeSeason] = await Promise.all([
    db.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.userId, senderUserId),
        eq(subscriptions.creatorId, creator.id),
        eq(subscriptions.status, "active"),
      ),
      columns: { id: true },
    }),
    db.query.fanPassSeasons.findFirst({
      where: and(
        eq(fanPassSeasons.status, "active"),
        gte(fanPassSeasons.endDate, now),
      ),
      columns: { id: true, featuredCreatorId: true },
      orderBy: [desc(fanPassSeasons.updatedAt)],
    }),
  ]);

  if (activeSeason) {
    const vipMember = await db.query.fanPassVipMembers.findFirst({
      where: and(
        eq(fanPassVipMembers.userId, senderUserId),
        eq(fanPassVipMembers.seasonId, activeSeason.id),
        or(isNull(fanPassVipMembers.expiresAt), gt(fanPassVipMembers.expiresAt, new Date())),
      ),
      columns: { id: true },
    });
    if (vipMember) return { amount: 10, reason: "fan_pass_vip", seasonId: activeSeason.id };
  }

  if (!subscription) return null;

  return {
    amount: activeSeason?.featuredCreatorId === creatorUserId ? 15 : 10,
    reason: "creator_subscription",
    seasonId: activeSeason?.id ?? null,
  };
}

export async function awardCreatorMessageFanPassXp(
  userId: string,
  seasonId: number,
  amount: number,
): Promise<void> {
  await awardXp(userId, seasonId, amount);
}

export async function getCreatorDmAccess(
  senderUserId: string,
  creatorUserId: string,
): Promise<CreatorDmAccess | null> {
  const creator = await db.query.creators.findFirst({
    where: eq(creators.userId, creatorUserId),
    columns: { id: true, rarity: true },
  });
  if (!creator) return null;

  const [subscription, activeSeason] = await Promise.all([
    db.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.userId, senderUserId),
        eq(subscriptions.creatorId, creator.id),
        eq(subscriptions.status, "active"),
      ),
      columns: { id: true },
    }),
    db.query.fanPassSeasons.findFirst({
      where: eq(fanPassSeasons.status, "active"),
      columns: { id: true },
      orderBy: [desc(fanPassSeasons.updatedAt)],
    }),
  ]);

  let isVip = false;
  if (activeSeason) {
    const vipMember = await db.query.fanPassVipMembers.findFirst({
      where: and(
        eq(fanPassVipMembers.userId, senderUserId),
        eq(fanPassVipMembers.seasonId, activeSeason.id),
        or(isNull(fanPassVipMembers.expiresAt), gt(fanPassVipMembers.expiresAt, new Date())),
      ),
      columns: { id: true },
    });
    isVip = Boolean(vipMember);
  }
  if (subscription || isVip) return null;

  const now = new Date();
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const [count] = await db
    .select({ sentToday: sql<number>`count(*)` })
    .from(messages)
    .where(and(
      eq(messages.fromUserId, senderUserId),
      eq(messages.toUserId, creatorUserId),
      gte(messages.createdAt, dayStart),
      lt(messages.createdAt, dayEnd),
    ));

  const limit = DAILY_MESSAGE_LIMITS[creator.rarity];
  const sentToday = Number(count?.sentToday ?? 0);
  return {
    limited: true,
    rarity: creator.rarity,
    limit,
    sentToday,
    remaining: Math.max(0, limit - sentToday),
  };
}
