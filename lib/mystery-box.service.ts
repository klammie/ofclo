import { db } from "@/db";
import {
  creators,
  fanPassSeasons,
  fanPassVipMembers,
  profiles,
  subscriptions,
  user,
  userInventory,
  shopPurchaseLog,
  userCoinBalance,
  shopItems,
} from "@/db/schema";
import { and, eq, gte, gt, ne, or, sql } from "drizzle-orm";
import {
  MYSTERY_BOXES,
  REWARD_POOLS,
  RARITY_RATES,
  type MysteryBoxType,
  type RewardItem,
  type Rarity,
} from "@/lib/types";
import {
  getActiveBoosterMultiplier,
  ensureBoosterCatalogItem,
  grantCoinsWithBooster,
} from "@/lib/shop-boosters.service";

// ─── Roll a rarity tier ───────────────────────────────────────────────────────
// Uses the configured drop rates: 60% common, 26% rare, 12% epic, 2% legendary

export function rollRarity(): Rarity {
  const roll = Math.random(); // 0.0 – 1.0
  if (roll < RARITY_RATES.legendary)                           return "legendary"; // 0–0.02
  if (roll < RARITY_RATES.legendary + RARITY_RATES.epic)      return "epic";       // 0.02–0.14
  if (roll < RARITY_RATES.legendary + RARITY_RATES.epic + RARITY_RATES.rare) return "rare"; // 0.14–0.40
  return "common";                                                                  // 0.40–1.0
}

// ─── Roll a reward from a pool ────────────────────────────────────────────────

const SHOP_BOX_SETTINGS: Record<string, { pool: MysteryBoxType | "all"; minimumRarity?: Rarity; exactRarity?: Rarity }> = {
  mystery_box_std: { pool: "gifts_badges", exactRarity: "common" },
  mystery_box_creator: { pool: "creator", minimumRarity: "common" },
  mystery_box_gifts_badges: { pool: "gifts_badges", minimumRarity: "common" },
  mystery_box_boosters: { pool: "boosters", minimumRarity: "rare" },
  mystery_box_power: { pool: "boosters", minimumRarity: "epic" },
  mystery_box_creator_epic: { pool: "creator", minimumRarity: "epic" },
  mystery_box_creator_legendary: { pool: "creator", minimumRarity: "legendary" },
  mystery_box_gifts_badges_epic: { pool: "gifts_badges", minimumRarity: "epic" },
  mystery_box_gifts_badges_legendary: { pool: "gifts_badges", minimumRarity: "legendary" },
  mystery_box_premium: { pool: "gifts_badges", exactRarity: "legendary" },
};

type ShopBoxSettings = { pool: MysteryBoxType | "all"; minimumRarity?: Rarity; exactRarity?: Rarity };

const STANDARD_BOX_COIN_REWARD_CHANCE = 0.2;
const PREMIUM_BOX_VIP_REWARD_CHANCE = 0.05;

type ActiveCreator = {
  id: string;
  name: string;
  username: string;
  rarity: Rarity;
};

async function getActiveCreators(userId: string): Promise<ActiveCreator[]> {
  return db
    .select({
      id: creators.id,
      name: user.name,
      username: profiles.username,
      rarity: creators.rarity,
    })
    .from(creators)
    .innerJoin(user, eq(user.id, creators.userId))
    .innerJoin(profiles, eq(profiles.id, creators.userId))
    .where(and(
      eq(creators.status, "active"),
      eq(creators.isArchived, false),
      ne(creators.userId, userId),
    ));
}

function rollWeightedRarity(availableRarities: Rarity[]): Rarity {
  if (availableRarities.length === 0) throw new Error("EMPTY_REWARD_POOL");
  const totalWeight = availableRarities.reduce((total, rarity) => total + RARITY_RATES[rarity], 0);
  let roll = Math.random() * totalWeight;
  for (const candidate of availableRarities) {
    roll -= RARITY_RATES[candidate];
    if (roll < 0) return candidate;
  }
  return availableRarities[availableRarities.length - 1];
}

function creatorReward(creator: ActiveCreator): RewardItem {
  return {
    id: `creator_account_${creator.id}`,
    name: creator.name,
    description: `You unlocked @${creator.username} with a free 30-day subscription.`,
    icon: "🎬",
    rarity: creator.rarity,
    type: "vip_pass",
    rewardType: "creator",
    creatorId: creator.id,
    creatorUsername: creator.username,
  };
}

async function rollShopBoxReward(settings: ShopBoxSettings, userId: string): Promise<RewardItem> {
  const rarityOrder: Rarity[] = ["common", "rare", "epic", "legendary"];
  const minimumIndex = settings.minimumRarity ? rarityOrder.indexOf(settings.minimumRarity) : 0;
  const rarityOptions = settings.exactRarity ? [settings.exactRarity] : rarityOrder.slice(minimumIndex);
  const activeCreators = settings.pool === "creator" || settings.pool === "all"
    ? await getActiveCreators(userId)
    : [];
  const availableRarities = settings.pool === "creator"
    ? rarityOptions.filter((rarity) => activeCreators.some((creator) => creator.rarity === rarity))
    : rarityOptions;
  if (settings.pool === "creator" && availableRarities.length === 0) {
    throw new Error("NO_ELIGIBLE_CREATORS");
  }
  const rarity = rollWeightedRarity(availableRarities);

  if (settings.pool === "gifts_badges"
      && settings.exactRarity === "legendary"
      && Math.random() < PREMIUM_BOX_VIP_REWARD_CHANCE) {
    return {
      id: "mystery_box_vip_pass",
      name: "1 Month VIP Fan Pass",
      description: "Unlock one month of Fan Pass VIP access.",
      icon: "💎",
      rarity: "legendary",
      type: "vip_pass",
      rewardType: "vip_pass",
    };
  }

  if (settings.pool === "gifts_badges"
      && settings.exactRarity === "common"
      && Math.random() < STANDARD_BOX_COIN_REWARD_CHANCE) {
    const rewardAmount = Math.floor(Math.random() * 41) + 10;
    return {
      id: `mystery_box_coins_${rewardAmount}`,
      name: `${rewardAmount} Coins`,
      description: "A small coin bonus from your mystery box.",
      icon: "🪙",
      rarity,
      type: "coins",
      rewardType: "coins",
      rewardAmount,
    };
  }

  if (settings.pool === "gifts_badges"
      && (settings.exactRarity === "common" || settings.exactRarity === "legendary")) {
    const availableItems = await db.query.shopItems.findMany({
      where: and(
        eq(shopItems.isActive, true),
        eq(shopItems.rarity, rarity),
      ),
      columns: {
        id: true,
        name: true,
        description: true,
        icon: true,
        type: true,
        rarity: true,
      },
    });
    const eligibleItems = availableItems.filter((item) => item.type === "gift" || item.type === "badge");
    if (eligibleItems.length === 0) throw new Error("EMPTY_REWARD_POOL");
    const item = eligibleItems[Math.floor(Math.random() * eligibleItems.length)];
    if (item.type !== "gift" && item.type !== "badge") throw new Error("EMPTY_REWARD_POOL");
    return {
      id: item.id,
      name: item.name,
      description: item.description,
      icon: item.icon,
      rarity: item.rarity,
      type: item.type,
      rewardType: item.type,
    };
  }

  const rewards = settings.pool === "creator"
    ? activeCreators.filter((creator) => creator.rarity === rarity).map(creatorReward)
    : [
        ...(settings.pool === "all"
          ? (Object.keys(REWARD_POOLS) as MysteryBoxType[])
              .filter((type) => type !== "creator")
              .map((type) => REWARD_POOLS[type][rarity])
          : [REWARD_POOLS[settings.pool][rarity]]).flat(),
        ...activeCreators.filter((creator) => creator.rarity === rarity).map(creatorReward),
      ].filter((reward) => settings.pool !== "gifts_badges"
        || reward.rewardType === "gift"
        || reward.rewardType === "badge");
  if (rewards.length === 0) throw new Error("EMPTY_REWARD_POOL");
  return rewards[Math.floor(Math.random() * rewards.length)];
}

export async function rollReward(boxType: MysteryBoxType, userId: string): Promise<RewardItem> {
  return rollShopBoxReward({ pool: boxType, minimumRarity: "common" }, userId);
}

async function grantFanPassVipReward(userId: string): Promise<void> {
  const now = new Date();
  const season = await db.query.fanPassSeasons.findFirst({
    where: and(
      eq(fanPassSeasons.status, "active"),
      gte(fanPassSeasons.endDate, now),
    ),
    orderBy: (seasons, { desc }) => [desc(seasons.updatedAt)],
  });
  if (!season) throw new Error("NO_ACTIVE_SEASON");

  const memberships = await db.query.fanPassVipMembers.findMany({
    where: and(
      eq(fanPassVipMembers.userId, userId),
      or(
        eq(fanPassVipMembers.seasonId, season.id),
        gt(fanPassVipMembers.expiresAt, now),
      ),
    ),
  });
  const currentSeasonMembership = memberships.find((membership) => membership.seasonId === season.id);
  const activeTermMembership = memberships
    .filter((membership) => membership.expiresAt && membership.expiresAt > now)
    .sort((a, b) => b.expiresAt!.getTime() - a.expiresAt!.getTime())[0];

  if (currentSeasonMembership && !currentSeasonMembership.expiresAt && !activeTermMembership) return;

  const membershipToExtend = activeTermMembership ?? currentSeasonMembership;
  const expiresAt = new Date(activeTermMembership?.expiresAt ?? now);
  const day = expiresAt.getUTCDate();
  expiresAt.setUTCDate(1);
  expiresAt.setUTCMonth(expiresAt.getUTCMonth() + 1);
  const lastDay = new Date(Date.UTC(expiresAt.getUTCFullYear(), expiresAt.getUTCMonth() + 1, 0)).getUTCDate();
  expiresAt.setUTCDate(Math.min(day, lastDay));

  if (membershipToExtend) {
    await db.update(fanPassVipMembers)
      .set({ purchasedAt: now, paymentRef: "mystery_box_vip_reward", expiresAt })
      .where(eq(fanPassVipMembers.id, membershipToExtend.id));
  } else {
    await db.insert(fanPassVipMembers).values({
      userId,
      seasonId: season.id,
      paymentRef: "mystery_box_vip_reward",
      expiresAt,
    });
  }
}

// ─── Open a mystery box ───────────────────────────────────────────────────────
// 1. Deduct coins
// 2. Roll the reward
// 3. Apply the reward (add to inventory / add coins / add to streak freezes)
// 4. Log the purchase

export async function openMysteryBox(userId: string, boxTypeOrId: string): Promise<{
  success:  boolean;
  reward:   RewardItem;
  newCoinBalance: number;
}> {
  const boxDef = MYSTERY_BOXES.find((box) => box.id === boxTypeOrId);
  const shopBoxSettings = SHOP_BOX_SETTINGS[boxTypeOrId];
  if (!boxDef && !shopBoxSettings) {
    throw new Error("INVALID_BOX");
  }

  let shopBoxPrice: number | undefined;
  if (shopBoxSettings) {
    const shopBox = await db.query.shopItems.findFirst({
      where: and(eq(shopItems.id, boxTypeOrId), eq(shopItems.isActive, true)),
    });
    if (!shopBox || shopBox.type !== "mystery_box" || shopBox.isRealMoneyOnly) {
      throw new Error("INVALID_BOX");
    }
    shopBoxPrice = shopBox.coinPrice;
  }

  const coinPrice = boxDef ? boxDef.coinPrice : shopBoxPrice;
  if (coinPrice === undefined) throw new Error("INVALID_BOX");

  // ── Check coin balance ─────────────────────────────────────────────────────
  const balanceRow = await db.query.userCoinBalance.findFirst({
    where: eq(userCoinBalance.userId, userId),
  });
  const currentBalance = balanceRow?.balance ?? 0;

  if (currentBalance < coinPrice) {
    throw new Error("INSUFFICIENT_COINS");
  }

  // ── Roll the reward ────────────────────────────────────────────────────────
  let reward: RewardItem;
  if (boxDef) {
    reward = await rollReward(boxDef.id, userId);
  } else if (shopBoxSettings) {
    reward = await rollShopBoxReward(shopBoxSettings, userId);
  } else {
    throw new Error("INVALID_BOX");
  }

  // ── Deduct coins atomically ────────────────────────────────────────────────
  await db
    .insert(userCoinBalance)
    .values({
      userId,
      balance:         currentBalance - coinPrice,
      lifetimeEarned:  0,
      lifetimeSpent:   coinPrice,
    })
    .onConflictDoUpdate({
      target: userCoinBalance.userId,
      set: {
        balance:       sql`${userCoinBalance.balance} - ${coinPrice}`,
        lifetimeSpent: sql`${userCoinBalance.lifetimeSpent} + ${coinPrice}`,
        updatedAt:     new Date(),
      },
    });

  const newBalance = currentBalance - coinPrice;

  // ── Apply reward ───────────────────────────────────────────────────────────

  await ensureBoosterCatalogItem(reward);
  if (reward.rewardType === "creator" && reward.creatorId) {
    await grantCreatorSubscription(userId, reward.creatorId);
  } else if (reward.rewardType === "vip_pass") {
    await grantFanPassVipReward(userId);
  } else if (reward.rewardType === "coins" && reward.rewardAmount) {
    await grantCoinsWithBooster(userId, reward.rewardAmount);
  } else {
    // Add item to inventory (badges, emotes, titles, frames, boosters, freezes, gifts)
    const existingItem = await db.query.userInventory.findFirst({
      where: (t, { and }) => and(
        eq(t.userId, userId),
        eq(t.itemId, reward.id),
      ),
    });

    if (existingItem) {
      // Stack quantity for consumables (freezes, boosters)
      const stackable = ["streak_freeze", "booster_xp", "booster_coin", "gift", "mystery_box"].includes(reward.rewardType);
      if (stackable) {
        await db
          .update(userInventory)
          .set({ quantity: sql`${userInventory.quantity} + 1` })
          .where(eq(userInventory.id, existingItem.id));
      }
      // Non-stackable items (badges, frames, titles, emotes) — user already has it, nothing to do
    } else {
      await db.insert(userInventory).values({
        userId,
        itemId:   reward.id,
        quantity: reward.rewardAmount ?? 1,
        purchasedAt: new Date(),
        // For boosters, set active-until if you want immediate activation:
        // boosterActiveUntil: reward.rewardType === "booster_xp"
        //   ? new Date(Date.now() + (reward.boosterDurationHours ?? 1) * 3600000)
        //   : undefined,
      });
    }
  }

  // ── Log purchase ───────────────────────────────────────────────────────────
  await db.insert(shopPurchaseLog).values({
    userId,
    itemId:             shopBoxSettings ? boxTypeOrId : `mystery_box_${boxTypeOrId}`,
    currency:           "coins",
    coinAmount:         coinPrice,
    coinsAfterPurchase: newBalance,
    purchasedAt:        new Date(),
  });

  return {
    success:        true,
    reward,
    newCoinBalance: reward.rewardType === "coins" && reward.rewardAmount
      ? newBalance + Math.round(reward.rewardAmount * await getActiveBoosterMultiplier(userId, "booster_coin"))
      : newBalance,
  };
}

export async function openOwnedMysteryBox(
  userId: string,
  inventoryId: number | undefined,
  itemId: string | undefined,
): Promise<{ success: boolean; reward: RewardItem; newCoinBalance: number }> {
  const ownedBox = await db.query.userInventory.findFirst({
    where: (inventory, { and, eq }) => and(
      eq(inventory.userId, userId),
      inventoryId !== undefined
        ? eq(inventory.id, inventoryId)
        : eq(inventory.itemId, itemId ?? ""),
    ),
  });
  if (!ownedBox || ownedBox.quantity < 1) throw new Error("BOX_NOT_OWNED");

  const box = await db.query.shopItems.findFirst({
    where: and(eq(shopItems.id, ownedBox.itemId), eq(shopItems.isActive, true)),
  });
  const settings = SHOP_BOX_SETTINGS[ownedBox.itemId];
  if (!box || box.type !== "mystery_box" || !settings) throw new Error("INVALID_BOX");

  const reward = await rollShopBoxReward(settings, userId);
  await ensureBoosterCatalogItem(reward);
  if (ownedBox.quantity === 1) {
    await db.delete(userInventory).where(eq(userInventory.id, ownedBox.id));
  } else {
    await db.update(userInventory)
      .set({ quantity: sql`${userInventory.quantity} - 1`, updatedAt: new Date() })
      .where(eq(userInventory.id, ownedBox.id));
  }

  if (reward.rewardType === "creator" && reward.creatorId) {
    await grantCreatorSubscription(userId, reward.creatorId);
  } else if (reward.rewardType === "vip_pass") {
    await grantFanPassVipReward(userId);
  } else if (reward.rewardType === "coins" && reward.rewardAmount) {
    await grantCoinsWithBooster(userId, reward.rewardAmount);
  } else {
    const existingReward = await db.query.userInventory.findFirst({
      where: (inventory, { and, eq }) => and(
        eq(inventory.userId, userId),
        eq(inventory.itemId, reward.id),
      ),
    });
    const stackable = ["streak_freeze", "booster_xp", "booster_coin", "gift", "mystery_box"].includes(reward.rewardType);
    if (existingReward && stackable) {
      await db.update(userInventory)
        .set({ quantity: sql`${userInventory.quantity} + 1`, updatedAt: new Date() })
        .where(eq(userInventory.id, existingReward.id));
    } else if (!existingReward) {
      await db.insert(userInventory).values({
        userId,
        itemId: reward.id,
        quantity: reward.rewardAmount ?? 1,
        purchasedAt: new Date(),
        source: "mystery_box",
      });
    }
  }

  const balance = await db.query.userCoinBalance.findFirst({
    where: eq(userCoinBalance.userId, userId),
  });
  return { success: true, reward, newCoinBalance: balance?.balance ?? 0 };
}

async function grantCreatorSubscription(userId: string, creatorId: string): Promise<void> {
  const now = new Date();
  const existing = await db.query.subscriptions.findFirst({
    where: and(
      eq(subscriptions.userId, userId),
      eq(subscriptions.creatorId, creatorId),
    ),
  });

  if (existing?.status === "active" && existing.currentPeriodEnd > now) {
    await db.update(subscriptions)
      .set({
        currentPeriodEnd: new Date(existing.currentPeriodEnd.getTime() + 30 * 24 * 60 * 60 * 1000),
        updatedAt: now,
      })
      .where(eq(subscriptions.id, existing.id));
    return;
  }

  const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  if (existing) {
    await db.update(subscriptions)
      .set({
        tier: "standard",
        status: "active",
        priceAtSubscription: "0.00",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelledAt: null,
        updatedAt: now,
      })
      .where(eq(subscriptions.id, existing.id));
    return;
  }

  await db.insert(subscriptions).values({
    userId,
    creatorId,
    tier: "standard",
    status: "active",
    priceAtSubscription: "0.00",
    currentPeriodStart: now,
    currentPeriodEnd: periodEnd,
  });
}

// ─── Seed mystery box shop items ──────────────────────────────────────────────
// Run once: npx tsx --env-file=.env.local scripts/seed-mystery-boxes.ts

export async function seedMysteryBoxShopItems() {
  const items = MYSTERY_BOXES.map((box) => ({
    id:               `mystery_box_${box.id}`,
    name:             box.name,
    description:      box.description,
    icon:             box.icon,
    type:             "mystery_box" as const,
    category:         "mystery_boxes",
    rarity:           "epic" as const,
    coinPrice:        box.coinPrice,
    realPriceCents:   null,
    isCoinsOnly:      true,
    isRealMoneyOnly:  false,
    isFeatured:       true,
    isLimitedTime:    false,
    isActive:         true,
    sortOrder:        MYSTERY_BOXES.indexOf(box),
  }));

  await db.insert(shopItems).values(items).onConflictDoNothing();
  console.log(`Seeded ${items.length} mystery box shop items ✓`);
}

// ─── Seed all reward items into shop_items (for inventory display) ─────────────

export async function seedAllRewardItems() {
  const { REWARD_POOLS } = await import("@/lib/types");

  const allItems: any[] = [];
  for (const boxType of Object.keys(REWARD_POOLS)) {
    const pool = REWARD_POOLS[boxType as MysteryBoxType];
    for (const rarity of Object.keys(pool) as Rarity[]) {
      for (const item of pool[rarity]) {
        if (item.rewardType === "creator") continue;
        allItems.push({
          id:             item.id,
          name:           item.name,
          description:    item.description,
          icon:           item.icon,
          type:           item.type,
          category:       item.rewardType,
          rarity:         item.rarity,
          coinPrice:      0,           // not purchasable directly
          isCoinsOnly:    true,
          isRealMoneyOnly: false,
          isFeatured:     false,
          isLimitedTime:  false,
          isActive:       false,       // not listed in shop, only awarded via boxes
          sortOrder:      0,
          boosterMultiplier: item.boosterMultiplier,
          boosterDurationHours: item.boosterDurationHours,
        });
      }
    }
  }

  // Deduplicate by id
  const unique = Array.from(new Map(allItems.map((i) => [i.id, i])).values());
  await db.insert(shopItems).values(unique).onConflictDoUpdate({
    target: shopItems.id,
    set: {
      boosterMultiplier: sql`excluded.booster_multiplier`,
      boosterDurationHours: sql`excluded.booster_duration_hours`,
    },
  });
  console.log(`Seeded ${unique.length} reward items ✓`);
}