import { db } from "@/db";
import { shopItems, userInventory } from "@/db/schema";
import { and, eq, gt, inArray } from "drizzle-orm";

export interface EquippedBadge {
  id: string;
  name: string;
  icon: string;
  rarity: string;
}

export async function getEquippedBadgesByUser(userIds: string[]): Promise<Map<string, EquippedBadge[]>> {
  const badgesByUser = new Map<string, EquippedBadge[]>();
  const uniqueUserIds = [...new Set(userIds)];
  if (uniqueUserIds.length === 0) return badgesByUser;

  const rows = await db
    .select({
      userId: userInventory.userId,
      id: shopItems.id,
      name: shopItems.name,
      icon: shopItems.icon,
      rarity: shopItems.rarity,
    })
    .from(userInventory)
    .innerJoin(shopItems, eq(shopItems.id, userInventory.itemId))
    .where(and(
      inArray(userInventory.userId, uniqueUserIds),
      eq(userInventory.isEquipped, true),
      eq(shopItems.type, "badge"),
      gt(userInventory.quantity, 0),
    ));

  for (const badge of rows) {
    const userBadges = badgesByUser.get(badge.userId) ?? [];
    userBadges.push({
      id: badge.id,
      name: badge.name,
      icon: badge.icon,
      rarity: badge.rarity,
    });
    badgesByUser.set(badge.userId, userBadges);
  }

  return badgesByUser;
}
