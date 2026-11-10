//ofclo/app/shop/purchase/route

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { fanPassSeasons, shopItems } from "@/db/schema";
import { and, eq, gte } from "drizzle-orm";
import { purchaseWithCoins } from "@/lib/shop.service";
import {
  FanPassVipCoinError,
  purchaseFanPassVipWithCoins,
} from "@/lib/fanpass-vip-coin.service";
import { FAN_PASS_VIP_PLANS, type FanPassVipPlan } from "@/lib/fanpass-vip-pricing";
import type { ApiPurchaseError, ShopItem } from "@/lib/types";
import { grantStatusXp, STATUS_XP_REWARDS } from "@/lib/status-xp.service";
import { recordQuestAction } from "@/lib/quest-progress.service";

const ERROR_STATUS: Record<string, number> = {
  INSUFFICIENT_COINS: 402,
  ITEM_NOT_FOUND:     404,
  ALREADY_OWNED:      409,
  ALREADY_VIP:        409,
  OUT_OF_STOCK:       410,
  SERVER_ERROR:       500,
};

const VIP_PLAN_BY_ITEM_ID: Record<string, FanPassVipPlan> = {
  vip_pass_monthly: "monthly",
  vip_pass_3_months: "tri_monthly",
  vip_pass_yearly: "yearly",
};

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized", code: "UNAUTHORIZED" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { itemId, currency = "coins" } = body;

  if (!itemId) return NextResponse.json({ error: "itemId required", code: "ITEM_NOT_FOUND" }, { status: 400 });

  try {
    if (currency === "coins") {
      const item = await db.query.shopItems.findFirst({
        where: and(eq(shopItems.id, itemId), eq(shopItems.isActive, true)),
      });

      if (item?.type === "vip_pass") {
        const plan = VIP_PLAN_BY_ITEM_ID[item.id];
        const selectedPlan = FAN_PASS_VIP_PLANS.find((vipPlan) => vipPlan.id === plan);
        if (!selectedPlan) {
          return NextResponse.json({ error: "VIP plan not found", code: "ITEM_NOT_FOUND" }, { status: 404 });
        }

        const season = await db.query.fanPassSeasons.findFirst({
          where: and(
            eq(fanPassSeasons.status, "active"),
            gte(fanPassSeasons.endDate, new Date()),
          ),
          orderBy: (seasons, { desc }) => [desc(seasons.updatedAt)],
        });
        if (!season) {
          return NextResponse.json({ error: "No active Fan Pass season", code: "SEASON_NOT_FOUND" }, { status: 404 });
        }

        const result = await purchaseFanPassVipWithCoins(session.user.id, season.id, selectedPlan.id);
        await recordQuestAction(session.user.id, "shop_purchase");
        const statusXpGranted = await grantStatusXp(
          session.user.id,
          STATUS_XP_REWARDS.shopPurchase,
          "shop_purchase",
          result.transactionId,
          `Purchased ${item.name} from the shop`,
        );
        const shopItem: ShopItem = {
          id: item.id,
          name: item.name,
          description: item.description,
          icon: item.icon,
          type: item.type as ShopItem["type"],
          category: item.category as ShopItem["category"],
          rarity: item.rarity as ShopItem["rarity"],
          coinPrice: item.coinPrice,
          isCoinsOnly: item.isCoinsOnly,
          isRealMoneyOnly: item.isRealMoneyOnly,
          isFeatured: item.isFeatured,
          isLimitedTime: item.isLimitedTime,
          owned: false,
          quantity: 0,
        };
        return NextResponse.json({
          success: true,
          statusXpAwarded: statusXpGranted ? STATUS_XP_REWARDS.shopPurchase : 0,
          item: shopItem,
          newCoinBalance: result.coinsBalance,
          message: `${item.name} purchased! ${result.price} coins spent.`,
        });
      }

      const result = await purchaseWithCoins(session.user.id, itemId);
      await recordQuestAction(session.user.id, "shop_purchase");
      if (item?.type === "gift") {
        await recordQuestAction(session.user.id, "purchase_gift");
      }
      return NextResponse.json(result);
    }
    // Real money purchases → redirect to your payment provider (Stripe etc.)
    return NextResponse.json({ error: "Real money checkout not implemented", code: "SERVER_ERROR" }, { status: 501 });
  } catch (e: any) {
    if (e instanceof FanPassVipCoinError) {
      return NextResponse.json(
        { error: e.message, code: e.code },
        { status: e.status },
      );
    }
    const code = e.message in ERROR_STATUS ? e.message : "SERVER_ERROR";
    const err: ApiPurchaseError = { error: e.message, code: code as any };
    console.error("[POST /api/shop/purchase]", e);
    return NextResponse.json(err, { status: ERROR_STATUS[code] ?? 500 });
  }
}