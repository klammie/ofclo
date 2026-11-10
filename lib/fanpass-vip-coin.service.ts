// lib/fanpass-vip-coin.service.ts
// ─────────────────────────────────────────────────────────────────────────────
// Handles purchasing Fan Pass VIP status using coins instead of real currency.
// Mirrors the pattern from subscription-coin.service.ts for creator subscriptions.
// ─────────────────────────────────────────────────────────────────────────────

import { randomUUID } from "crypto";
import { and, eq, gte, gt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  fanPassSeasons,
  fanPassVipMembers,
  userCoinBalance,
  userWallet,
  walletTransactions,
} from "@/db/schema";
import { getUserCoinBalance } from "@/lib/shop.service";
import { FAN_PASS_VIP_PLANS, type FanPassVipPlan } from "@/lib/fanpass-vip-pricing";

export class FanPassVipCoinError extends Error {
  constructor(
    message: string,
    readonly code: "ALREADY_VIP" | "INSUFFICIENT_COINS" | "SEASON_NOT_FOUND" | "SEASON_INACTIVE" | "INVALID_PRICE" | "INVALID_PLAN",
    readonly status: number,
    readonly coinsRequired?: number,
  ) {
    super(message);
  }
}

async function restoreCoins(userId: string, coins: number, transactionId: string) {
  const restorations = await Promise.allSettled([
    db.update(userCoinBalance)
      .set({
        balance: sql`${userCoinBalance.balance} + ${coins}`,
        lifetimeSpent: sql`MAX(0, ${userCoinBalance.lifetimeSpent} - ${coins})`,
        updatedAt: new Date(),
      })
      .where(eq(userCoinBalance.userId, userId)),
    db.update(userWallet)
      .set({
        coinsBalance: sql`${userWallet.coinsBalance} + ${coins}`,
        lifetimeCoinsSpent: sql`MAX(0, ${userWallet.lifetimeCoinsSpent} - ${coins})`,
        updatedAt: new Date(),
      })
      .where(eq(userWallet.userId, userId)),
    db.update(walletTransactions)
      .set({ status: "failed", updatedAt: new Date() })
      .where(eq(walletTransactions.id, transactionId)),
  ]);
  const failure = restorations.find((result) => result.status === "rejected");
  if (failure?.status === "rejected") {
    throw new Error("Failed to fully restore coins after a Fan Pass VIP purchase error", { cause: failure.reason });
  }
}

async function chargeCoins(userId: string, coins: number, transactionId: string) {
  if (coins === 0) return { balance: await getUserCoinBalance(userId) };

  const [debit] = await db.update(userCoinBalance)
    .set({
      balance: sql`${userCoinBalance.balance} - ${coins}`,
      lifetimeSpent: sql`${userCoinBalance.lifetimeSpent} + ${coins}`,
      updatedAt: new Date(),
    })
    .where(and(
      eq(userCoinBalance.userId, userId),
      gte(userCoinBalance.balance, coins),
    ))
    .returning({ balance: userCoinBalance.balance });

  if (!debit) {
    throw new FanPassVipCoinError(
      "Not enough coins to purchase Fan Pass VIP.",
      "INSUFFICIENT_COINS",
      402,
      coins,
    );
  }

  try {
    await db.update(userWallet)
      .set({
        coinsBalance: debit.balance,
        lifetimeCoinsSpent: sql`${userWallet.lifetimeCoinsSpent} + ${coins}`,
        updatedAt: new Date(),
      })
      .where(eq(userWallet.userId, userId));
    await db.insert(walletTransactions).values({
      id: transactionId,
      userId,
      type: "coin_spend",
      status: "completed",
      currency: "coins",
      amountCents: coins,
      coinsAmount: coins,
      description: `Fan Pass VIP purchase — ${coins} coins`,
    });
  } catch (error) {
    try {
      await restoreCoins(userId, coins, transactionId);
    } catch (restoreError) {
      console.error("[Fan Pass VIP coins] Failed to restore coins after ledger error:", restoreError);
    }
    throw error;
  }

  return { balance: debit.balance };
}

async function refundFailedPurchase(
  userId: string,
  coins: number,
  transactionId: string,
) {
  if (coins === 0) return;
  try {
    await restoreCoins(userId, coins, transactionId);
  } catch (error) {
    console.error("[Fan Pass VIP coins] Failed to restore coins after purchase persistence error:", error);
    throw new Error("Fan Pass VIP purchase failed and its coin refund could not be completed", {
      cause: error,
    });
  }
}

function addCalendarMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

export async function purchaseFanPassVipWithCoins(
  userId: string,
  seasonId: number,
  plan: FanPassVipPlan,
) {
  const selectedPlan = FAN_PASS_VIP_PLANS.find((item) => item.id === plan);
  if (!selectedPlan) {
    throw new FanPassVipCoinError("Invalid Fan Pass VIP plan.", "INVALID_PLAN", 400);
  }

  // 1. Get the active season and validate
  const season = await db.query.fanPassSeasons.findFirst({
    where: eq(fanPassSeasons.id, seasonId),
  });

  if (!season) {
    throw new FanPassVipCoinError("Fan Pass season not found.", "SEASON_NOT_FOUND", 404);
  }

  if (season.status !== "active") {
    throw new FanPassVipCoinError("Fan Pass season is not active.", "SEASON_INACTIVE", 400);
  }

  // Legacy null-expiration memberships remain limited to their original season.
  const memberships = await db.query.fanPassVipMembers.findMany({
    where: and(
      eq(fanPassVipMembers.userId, userId),
      or(
        eq(fanPassVipMembers.seasonId, seasonId),
        gt(fanPassVipMembers.expiresAt, new Date()),
      ),
    ),
  });
  const currentSeasonMembership = memberships.find((membership) => membership.seasonId === seasonId);
  const now = new Date();
  const activeTermMemberships = memberships
    .filter((membership) => membership.expiresAt && membership.expiresAt > now)
    .sort((a, b) => b.expiresAt!.getTime() - a.expiresAt!.getTime());
  const membershipToExtend = activeTermMemberships[0] ?? currentSeasonMembership ?? null;

  if (currentSeasonMembership && !currentSeasonMembership.expiresAt && !activeTermMemberships.length) {
    throw new FanPassVipCoinError("You already have Fan Pass VIP for this season.", "ALREADY_VIP", 409);
  }

  // 3. Validate the configured plan price
  const price = selectedPlan.coins;
  if (!Number.isSafeInteger(price) || price < 0) {
    throw new FanPassVipCoinError("Invalid Fan Pass VIP price.", "INVALID_PRICE", 400);
  }

  // 4. Check user's coin balance
  const coinsBalance = await getUserCoinBalance(userId);
  if (coinsBalance < price) {
    throw new FanPassVipCoinError(
      `You need ${price} coins, but have ${coinsBalance}.`,
      "INSUFFICIENT_COINS",
      402,
      price,
    );
  }

  // 5. Charge coins
  const transactionId = randomUUID();
  const charge = await chargeCoins(userId, price, transactionId);
  const expiresAt = addCalendarMonths(
    activeTermMemberships[0]?.expiresAt ?? now,
    selectedPlan.months,
  );

  // 6. Grant or extend paid VIP status across seasons
  try {
    if (membershipToExtend) {
      const [updatedMembership] = await db.update(fanPassVipMembers)
        .set({
          purchasedAt: now,
          paymentRef: transactionId,
          expiresAt,
        })
        .where(eq(fanPassVipMembers.id, membershipToExtend.id))
        .returning({ id: fanPassVipMembers.id });
      if (!updatedMembership) throw new Error("Fan Pass VIP membership was updated by another request");
    } else {
      await db.insert(fanPassVipMembers).values({
        userId,
        seasonId,
        paymentRef: transactionId,
        expiresAt,
      });
    }

    return {
      success: true,
      coinsBalance: charge.balance,
      price,
      expiresAt,
      plan,
      transactionId,
    };
  } catch (error) {
    // If VIP status couldn't be granted, refund the coins
    await refundFailedPurchase(userId, price, transactionId);
    throw error;
  }
}
