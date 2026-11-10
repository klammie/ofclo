// app/api/fan-pass/rewards/claim/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import {
  passRewardTrack,
  rewardClaims,
  userPassRewardClaims,
  userSeasonProgress,
  shopItems,
  userInventory,
} from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { getFeaturedRewardMedia } from "@/lib/feature-creator-rewards.service";
import { awardXp } from "@/lib/fan-pass.service";
import { getUserIsFanPassVip } from "@/lib/fanpass-vip-status.service";
import { grantCoinsWithBooster } from "@/lib/shop-boosters.service";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;
  const body = await req.json().catch(() => ({}));
  const { seasonId, rewardId } = body;
  const parsedSeasonId = Number(seasonId);
  const parsedRewardId = Number(rewardId);

  if (!Number.isInteger(parsedSeasonId) || parsedSeasonId < 1
      || !Number.isInteger(parsedRewardId) || parsedRewardId < 1) {
    return NextResponse.json({ error: "seasonId and rewardId required" }, { status: 400 });
  }

  try {
    // 1. Look up the reward
    const reward = await db.query.passRewardTrack.findFirst({
      where: and(
        eq(passRewardTrack.id, parsedRewardId),
        eq(passRewardTrack.seasonId, parsedSeasonId),
      ),
    });
    if (!reward) return NextResponse.json({ error: "Reward not found" }, { status: 404 });
    if (reward.level < 2) {
      return NextResponse.json({ error: "Fan Pass rewards start at level 2" }, { status: 403 });
    }

    const progress = await db.query.userSeasonProgress.findFirst({
      where: and(
        eq(userSeasonProgress.userId, userId),
        eq(userSeasonProgress.seasonId, parsedSeasonId),
      ),
    });
    if (!progress || progress.level < reward.level) {
      return NextResponse.json({ error: "This reward level has not been reached yet" }, { status: 403 });
    }

    // 2. Check not already claimed
    const [existingClaim, legacyClaim] = await Promise.all([
      db.query.rewardClaims.findFirst({
        where: and(
          eq(rewardClaims.userId, userId),
          eq(rewardClaims.seasonId, parsedSeasonId),
          eq(rewardClaims.rewardId, reward.id),
        ),
      }),
      db.query.userPassRewardClaims.findFirst({
        where: and(
          eq(userPassRewardClaims.userId, userId),
          eq(userPassRewardClaims.seasonId, parsedSeasonId),
          eq(userPassRewardClaims.rewardId, reward.id),
        ),
      }),
    ]);
    if (existingClaim || legacyClaim) {
      return NextResponse.json({ error: "Reward already claimed" }, { status: 409 });
    }

    const isVip = await getUserIsFanPassVip(userId, parsedSeasonId);
    if ((reward.isVipOnly || reward.tier === "vip") && !isVip) {
      return NextResponse.json({ error: "This reward is exclusive to VIP Pass members" }, { status: 403 });
    }

    let inventoryItemId: string | null = null;
    let inventoryItemType: "badge" | "booster_xp" | "booster_coin" | "gift" | "vip_pass" | "streak_freeze" | "mystery_box" | "emote" | null = null;
    const meta = `${reward.rewardMeta ?? ""} ${reward.label ?? ""}`.toLowerCase();
    switch (reward.rewardType) {
      case "badge":
        if (meta.includes("gift")) {
          inventoryItemType = "gift";
          inventoryItemId = `fan_pass_reward_${reward.id}`;
        } else {
          inventoryItemType = "badge";
          inventoryItemId = meta.includes("legendary") || meta.includes("diamond") ? "badge_diamond"
            : meta.includes("epic") || meta.includes("crown") ? "badge_crown"
            : meta.includes("rare") || meta.includes("flame") ? "badge_flame"
            : "badge_star";
        }
        break;
      case "mystery_box":
        inventoryItemType = "mystery_box";
        inventoryItemId = meta.includes("creator") ? "mystery_box_creator"
          : meta.includes("premium") || meta.includes("high") ? "mystery_box_premium"
          : meta.includes("gift") ? "mystery_box_gifts_badges"
          : meta.includes("power") ? "mystery_box_boosters"
          : "mystery_box_std";
        break;
      case "streak_freeze":
        inventoryItemType = "streak_freeze";
        inventoryItemId = "streak_freeze_x1";
        break;
      case "booster_xp":
      case "booster_coin":
      case "emote":
      case "vip_pass":
        inventoryItemType = reward.rewardType;
        inventoryItemId = `fan_pass_reward_${reward.id}`;
        break;
    }

    if (inventoryItemId && inventoryItemType) {
      const multiplierMatch = meta.match(/(\d+(?:\.\d+)?)\s*[x×]/i);
      const durationMatch = meta.match(/(\d+(?:\.\d+)?)\s*(minutes?|mins?|m|hours?|hrs?|h)\b/i);
      const boosterMultiplier = multiplierMatch ? Number(multiplierMatch[1]) : 2;
      const boosterDurationHours = durationMatch
        ? Number(durationMatch[1]) * (/^(m|minutes?|mins?)$/i.test(durationMatch[2]) ? 1 / 60 : 1)
        : 24;
      const category = inventoryItemType === "badge" ? "badges"
        : inventoryItemType === "mystery_box" ? "mystery_boxes"
        : inventoryItemType === "vip_pass" ? "vip"
        : inventoryItemType === "booster_xp" || inventoryItemType === "booster_coin" ? "boosters"
        : inventoryItemType === "streak_freeze" ? "freezes"
        : inventoryItemType === "gift" ? "gifts"
        : "emotes";
      const existingShopItem = await db.query.shopItems.findFirst({
        where: eq(shopItems.id, inventoryItemId),
      });
      if (!existingShopItem) {
        await db.insert(shopItems).values({
          id: inventoryItemId,
          name: reward.label,
          description: reward.description || `Fan Pass reward: ${reward.label}`,
          icon: reward.icon,
          type: inventoryItemType,
          category,
          rarity: reward.rarity,
          coinPrice: 0,
          isCoinsOnly: true,
          isRealMoneyOnly: false,
          isActive: inventoryItemType === "mystery_box",
          ...(inventoryItemType === "booster_xp" || inventoryItemType === "booster_coin"
            ? { boosterMultiplier, boosterDurationHours }
            : {}),
        }).onConflictDoNothing();
      }
      const catalogItem = await db.query.shopItems.findFirst({
        where: eq(shopItems.id, inventoryItemId),
      });
      if (!catalogItem) throw new Error(`Failed to create shop catalog item for Fan Pass reward ${reward.id}`);
      if ((inventoryItemType === "booster_xp" || inventoryItemType === "booster_coin")
          && (catalogItem.boosterMultiplier !== boosterMultiplier
            || catalogItem.boosterDurationHours !== boosterDurationHours)) {
        await db.update(shopItems)
          .set({ boosterMultiplier, boosterDurationHours })
          .where(eq(shopItems.id, inventoryItemId));
      }
      if (inventoryItemType === "mystery_box" && !catalogItem.isActive) {
        await db.update(shopItems)
          .set({ isActive: true })
          .where(eq(shopItems.id, inventoryItemId));
      }
    }

    // Keep the shared reward-track claims table in sync with the track display.
    await db.insert(rewardClaims).values({
      userId,
      seasonId: parsedSeasonId,
      rewardId: reward.id,
      claimedAt: new Date(),
    });
    await db.insert(userPassRewardClaims).values({
      userId,
      seasonId: parsedSeasonId,
      rewardId: reward.id,
      claimedAt: new Date(),
    });

    let inventoryAdded = false;
    let featuredMedia: {
      postId: string;
      mediaUrl: string | null;
      mediaType: string | null;
      thumbnailUrl: string | null;
      caption: string | null;
    } | null = null;

    if (reward.rewardType === "exclusive_content") {
      featuredMedia = await getFeaturedRewardMedia(userId, parsedSeasonId, reward.id, isVip);

    } else if (inventoryItemId && inventoryItemType) {
      const quantity = reward.rewardAmount > 0 ? reward.rewardAmount : 1;
      const existingInv = await db.query.userInventory.findFirst({
        where: and(
          eq(userInventory.userId, userId),
          eq(userInventory.itemId, inventoryItemId),
        ),
      });
      if (existingInv) {
        await db.update(userInventory)
          .set({ quantity: sql`${userInventory.quantity} + ${quantity}`, updatedAt: new Date() })
          .where(eq(userInventory.id, existingInv.id));
      } else {
        await db.insert(userInventory).values({
          userId,
          itemId: inventoryItemId,
          quantity,
          isEquipped: false,
          source: "fan_pass",
          purchasedAt: new Date(),
        });
      }
      inventoryAdded = true;
      console.log(`[claim] Added ${quantity}x ${inventoryItemId} to inventory for user ${userId}`);

    } else if (reward.rewardType === "coins") {
      await grantCoinsWithBooster(userId, reward.rewardAmount);

    } else if (reward.rewardType === "xp") {
      await awardXp(userId, parsedSeasonId, reward.rewardAmount);
    }

    console.log(`[claim] user=${userId} reward=${reward.id} type=${reward.rewardType} amount=${reward.rewardAmount}`);

    return NextResponse.json({
      success: true,
      reward: {
        id:           reward.id,
        label:        reward.label,
        icon:         reward.icon,
        rewardType:   reward.rewardType,
        rewardAmount: reward.rewardAmount,
      },
      addedToInventory: inventoryAdded,
      featuredMedia,
    });

  } catch (e) {
    console.error("[fan-pass/rewards/claim] ERROR:", e);
    return NextResponse.json({ error: "Failed to claim reward" }, { status: 500 });
  }
}