import { db } from "@/db";
import {
  fanPassSeasons,
  shopItems,
  userCoinBalance,
  userInventory,
  userLoginStreak,
} from "@/db/schema";
import { and, eq, gt, sql } from "drizzle-orm";
import type { RewardItem } from "@/lib/types";

type BoosterType = "booster_xp" | "booster_coin";

export async function getActiveBoosterMultiplier(userId: string, type: BoosterType): Promise<number> {
  const activeBoosters = await db
    .select({ multiplier: shopItems.boosterMultiplier })
    .from(userInventory)
    .innerJoin(shopItems, eq(shopItems.id, userInventory.itemId))
    .where(and(
      eq(userInventory.userId, userId),
      eq(shopItems.type, type),
      gt(userInventory.boosterActiveUntil, new Date()),
    ));

  return activeBoosters.reduce(
    (highest, booster) => Math.max(highest, booster.multiplier ?? 1),
    1,
  );
}

export async function applyXpBooster(userId: string, amount: number): Promise<number> {
  const multiplier = await getActiveBoosterMultiplier(userId, "booster_xp");
  return Math.round(amount * multiplier);
}

export async function grantCoinsWithBooster(userId: string, amount: number): Promise<number> {
  if (amount <= 0) return 0;
  const multiplier = await getActiveBoosterMultiplier(userId, "booster_coin");
  const awarded = Math.round(amount * multiplier);
  const now = new Date();

  await db.insert(userCoinBalance)
    .values({
      userId,
      balance: awarded,
      lifetimeEarned: awarded,
      lifetimeSpent: 0,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: userCoinBalance.userId,
      set: {
        balance: sql`${userCoinBalance.balance} + ${awarded}`,
        lifetimeEarned: sql`${userCoinBalance.lifetimeEarned} + ${awarded}`,
        updatedAt: now,
      },
    });

  return awarded;
}

export async function ensureBoosterCatalogItem(reward: RewardItem): Promise<void> {
  if (reward.rewardType !== "booster_xp" && reward.rewardType !== "booster_coin") return;
  if (!reward.boosterMultiplier || !reward.boosterDurationHours) {
    throw new Error(`Booster reward ${reward.id} is missing its multiplier or duration`);
  }

  const existing = await db.query.shopItems.findFirst({
    where: eq(shopItems.id, reward.id),
  });
  if (existing) {
    if (existing.boosterMultiplier !== reward.boosterMultiplier
        || existing.boosterDurationHours !== reward.boosterDurationHours) {
      await db.update(shopItems)
        .set({
          boosterMultiplier: reward.boosterMultiplier,
          boosterDurationHours: reward.boosterDurationHours,
        })
        .where(eq(shopItems.id, reward.id));
    }
    return;
  }

  await db.insert(shopItems).values({
    id: reward.id,
    name: reward.name,
    description: reward.description,
    icon: reward.icon,
    type: reward.rewardType,
    category: "boosters",
    rarity: reward.rarity,
    coinPrice: 0,
    isCoinsOnly: true,
    isRealMoneyOnly: false,
    isActive: false,
    boosterMultiplier: reward.boosterMultiplier,
    boosterDurationHours: reward.boosterDurationHours,
  });
}

export async function activateOwnedShopItem(userId: string, inventoryId: number): Promise<{
  type: "booster_xp" | "booster_coin" | "streak_freeze";
  quantityAdded?: number;
  boosterActiveUntil?: Date;
}> {
  const [owned] = await db
    .select({
      inventoryId: userInventory.id,
      itemId: userInventory.itemId,
      quantity: userInventory.quantity,
      source: userInventory.source,
      type: shopItems.type,
      boosterMultiplier: shopItems.boosterMultiplier,
      boosterDurationHours: shopItems.boosterDurationHours,
    })
    .from(userInventory)
    .innerJoin(shopItems, eq(shopItems.id, userInventory.itemId))
    .where(and(
      eq(userInventory.id, inventoryId),
      eq(userInventory.userId, userId),
      gt(userInventory.quantity, 0),
    ))
    .limit(1);

  if (!owned) throw new Error("ITEM_NOT_OWNED");

  if (owned.type === "booster_xp" || owned.type === "booster_coin") {
    const multiplier = owned.boosterMultiplier;
    const durationHours = owned.boosterDurationHours;
    if (!multiplier || multiplier <= 1 || !durationHours || durationHours <= 0) {
      throw new Error("BOOSTER_NOT_CONFIGURED");
    }

    const activeUntil = new Date(Date.now() + durationHours * 60 * 60 * 1000);
    if (owned.quantity > 1) {
      await db.update(userInventory)
        .set({ quantity: sql`${userInventory.quantity} - 1`, updatedAt: new Date() })
        .where(eq(userInventory.id, owned.inventoryId));
      await db.insert(userInventory).values({
        userId,
        itemId: owned.itemId,
        quantity: 0,
        boosterActiveUntil: activeUntil,
        source: owned.source,
      });
    } else {
      await db.update(userInventory)
        .set({
          quantity: 0,
          boosterActiveUntil: activeUntil,
          updatedAt: new Date(),
        })
        .where(eq(userInventory.id, owned.inventoryId));
    }

    return { type: owned.type, boosterActiveUntil: activeUntil };
  }

  if (owned.type !== "streak_freeze") throw new Error("ITEM_NOT_USABLE");

  const activeSeason = await db.query.fanPassSeasons.findFirst({
    where: eq(fanPassSeasons.status, "active"),
  });
  if (!activeSeason) throw new Error("NO_ACTIVE_SEASON");

  const quantityAdded = owned.itemId.endsWith("_x3") ? 3 : 1;
  const now = new Date();
  await db.insert(userLoginStreak)
    .values({
      userId,
      seasonId: activeSeason.id,
      streakFreezes: quantityAdded,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [userLoginStreak.userId, userLoginStreak.seasonId],
      set: {
        streakFreezes: sql`${userLoginStreak.streakFreezes} + ${quantityAdded}`,
        updatedAt: now,
      },
    });

  if (owned.quantity === 1) {
    await db.delete(userInventory).where(eq(userInventory.id, owned.inventoryId));
  } else {
    await db.update(userInventory)
      .set({ quantity: sql`${userInventory.quantity} - 1`, updatedAt: now })
      .where(eq(userInventory.id, owned.inventoryId));
  }

  return { type: "streak_freeze", quantityAdded };
}
