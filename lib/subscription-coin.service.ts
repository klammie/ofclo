import { randomUUID } from "crypto";
import { and, eq, gte, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  creators,
  subscriptions,
  userCoinBalance,
  userWallet,
  walletTransactions,
} from "@/db/schema";
import { getUserCoinBalance } from "@/lib/shop.service";
import { getSubscriptionPrice } from "@/lib/subscription-pricing.service";
import { grantStatusXp, STATUS_XP_REWARDS } from "@/lib/status-xp.service";
import { getPlanPrice, type CreatorSubscriptionPlan } from "@/lib/creator-subscription-pricing";

export class SubscriptionCoinError extends Error {
  constructor(
    message: string,
    readonly code: "ALREADY_SUBSCRIBED" | "INSUFFICIENT_COINS" | "CREATOR_NOT_FOUND" | "INVALID_TIER",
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
    throw new Error("Failed to fully restore coins after a subscription error", { cause: failure.reason });
  }
}

async function chargeCoins(userId: string, coins: number, subscriptionId: string) {
  if (coins === 0) return { balance: await getUserCoinBalance(userId), transactionId: null };

  const transactionId = randomUUID();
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
    throw new SubscriptionCoinError(
      "Not enough coins to subscribe.",
      "INSUFFICIENT_COINS",
      402,
      coins,
    );
  }

  try {
    await db.insert(userWallet)
      .values({
        userId,
        coinsBalance: debit.balance,
        lifetimeCoinsSpent: coins,
      })
      .onConflictDoUpdate({
        target: userWallet.userId,
        set: {
          coinsBalance: debit.balance,
          lifetimeCoinsSpent: sql`${userWallet.lifetimeCoinsSpent} + ${coins}`,
          updatedAt: new Date(),
        },
      });
    await db.insert(walletTransactions).values({
      id: transactionId,
      userId,
      type: "coin_spend",
      status: "completed",
      currency: "coins",
      amountCents: coins,
      coinsAmount: coins,
      description: `Creator subscription — ${coins} coins`,
      linkedEntityId: subscriptionId,
    });
  } catch (error) {
    try {
      await restoreCoins(userId, coins, transactionId);
    } catch (restoreError) {
      console.error("[Subscription coins] Failed to restore coins after ledger error:", restoreError);
    }
    throw error;
  }

  return { balance: debit.balance, transactionId };
}

async function refundFailedSubscription(
  userId: string,
  coins: number,
  transactionId: string,
  subscriptionId: string,
) {
  if (coins === 0) return;
  try {
    await restoreCoins(userId, coins, transactionId);
  } catch (error) {
    console.error("[Subscription coins] Failed to restore coins after subscription persistence error:", error);
    throw new Error(`Subscription ${subscriptionId} failed and its coin refund could not be completed`, {
      cause: error,
    });
  }
}

export async function subscribeWithCoins(
  userId: string,
  creatorId: string,
  tier: "standard" | "vip",
  plan?: CreatorSubscriptionPlan,
) {
  const creator = await db.query.creators.findFirst({
    where: and(
      eq(creators.id, creatorId),
      eq(creators.status, "active"),
      eq(creators.isArchived, false),
    ),
  });
  if (!creator) {
    throw new SubscriptionCoinError("Creator not found or inactive.", "CREATOR_NOT_FOUND", 404);
  }

  const existing = await db.query.subscriptions.findFirst({
    where: and(
      eq(subscriptions.userId, userId),
      eq(subscriptions.creatorId, creatorId),
    ),
  });
  if (existing?.status === "active") {
    throw new SubscriptionCoinError("You're already subscribed to this creator.", "ALREADY_SUBSCRIBED", 409);
  }

  const claim = `coin_subscribe_${randomUUID()}`;
  if (existing) {
    const [claimed] = await db.update(subscriptions)
      .set({ renewalOrderId: claim, updatedAt: new Date() })
      .where(and(
        eq(subscriptions.id, existing.id),
        eq(subscriptions.status, existing.status),
        eq(subscriptions.currentPeriodEnd, existing.currentPeriodEnd),
        isNull(subscriptions.renewalOrderId),
      ))
      .returning({ id: subscriptions.id });
    if (!claimed) {
      throw new SubscriptionCoinError("Subscription is already being processed.", "ALREADY_SUBSCRIBED", 409);
    }
  }

  let pricing: Awaited<ReturnType<typeof getSubscriptionPrice>>;
  let months = 1;
  try {
    pricing = await getSubscriptionPrice(userId, creatorId, tier);
    if (!Number.isSafeInteger(pricing.finalPrice) || pricing.finalPrice < 0) {
      throw new SubscriptionCoinError("Invalid subscription price.", "INVALID_TIER", 400);
    }

    // Apply multi-month plan pricing if provided
    let finalPrice = pricing.finalPrice;
    if (plan) {
      const planPricing = getPlanPrice(pricing.finalPrice, plan);
      finalPrice = planPricing.totalPrice;
      months = planPricing.totalPrice / planPricing.monthlyPrice;
    }

    const coinsBalance = await getUserCoinBalance(userId);
    if (coinsBalance < finalPrice) {
      throw new SubscriptionCoinError(
        `You need ${finalPrice} coins, but have ${coinsBalance}.`,
        "INSUFFICIENT_COINS",
        402,
        finalPrice,
      );
    }

    const subscriptionId = existing?.id ?? randomUUID();
    const charge = await chargeCoins(userId, finalPrice, subscriptionId);
    const now = new Date();
    const periodEnd = new Date(now.getTime() + months * 30 * 24 * 60 * 60 * 1000);

    try {
      const values = {
        tier,
        status: "active" as const,
        priceAtSubscription: pricing.finalPriceUsd.toFixed(2),
        maxelpayOrderId: null,
        cryptoCurrency: null,
        cryptoNetwork: null,
        paymentStatus: "completed" as const,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        renewalOrderId: null,
        cancelledAt: null,
        updatedAt: now,
      };

      const [subscription] = existing
        ? await db.update(subscriptions)
            .set(values)
            .where(and(
              eq(subscriptions.id, existing.id),
              eq(subscriptions.renewalOrderId, claim),
            ))
            .returning()
        : await db.insert(subscriptions)
            .values({ id: subscriptionId, userId, creatorId, ...values })
            .returning();

      if (!subscription) throw new Error("Subscription was updated by another request");

      if (!existing) {
        await db.update(creators)
          .set({
            subscriberCount: sql`${creators.subscriberCount} + 1`,
            updatedAt: now,
          })
          .where(eq(creators.id, creatorId));
      }

      const statusXpAwarded = await grantStatusXp(
        userId,
        STATUS_XP_REWARDS.subscription,
        "subscription",
        charge.transactionId ?? claim,
        "Subscribed to a creator",
      );

      return {
        subscription,
        pricing,
        coinsBalance: charge.balance,
        statusXpAwarded: statusXpAwarded ? STATUS_XP_REWARDS.subscription : 0,
      };
    } catch (error) {
      if (charge.transactionId) {
        await refundFailedSubscription(userId, finalPrice, charge.transactionId, subscriptionId);
      }
      throw error;
    }
  } catch (error) {
    if (existing) {
      await db.update(subscriptions)
        .set({ renewalOrderId: null, updatedAt: new Date() })
        .where(and(
          eq(subscriptions.id, existing.id),
          eq(subscriptions.renewalOrderId, claim),
        ));
    }
    throw error;
  }
}

export async function renewSubscriptionWithCoins(
  userId: string,
  subscriptionId: string,
  options: { allowActive?: boolean; renewalClaim?: string } = {},
) {
  const subscription = await db.query.subscriptions.findFirst({
    where: and(
      eq(subscriptions.id, subscriptionId),
      eq(subscriptions.userId, userId),
    ),
  });
  if (!subscription) throw new Error("Subscription not found");
  if (subscription.status === "active" && !options.allowActive) {
    throw new SubscriptionCoinError("Subscription is already active.", "ALREADY_SUBSCRIBED", 409);
  }

  const coinsRequired = Math.round(Number(subscription.priceAtSubscription) * 100);
  if (!Number.isSafeInteger(coinsRequired) || coinsRequired < 0) {
    throw new Error("Invalid subscription renewal price");
  }

  const balance = await getUserCoinBalance(userId);
  if (balance < coinsRequired) {
    throw new SubscriptionCoinError(
      `You need ${coinsRequired} coins to renew, but have ${balance}.`,
      "INSUFFICIENT_COINS",
      402,
      coinsRequired,
    );
  }

  const charge = await chargeCoins(userId, coinsRequired, subscription.id);
  const now = new Date();
  const periodStart = subscription.currentPeriodEnd > now ? subscription.currentPeriodEnd : now;
  const periodEnd = new Date(periodStart.getTime() + 30 * 24 * 60 * 60 * 1000);

  try {
    const [updated] = await db.update(subscriptions)
      .set({
        status: "active",
        paymentStatus: "completed",
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        cancelledAt: null,
        renewalOrderId: null,
        updatedAt: now,
      })
      .where(and(
        eq(subscriptions.id, subscription.id),
        eq(subscriptions.userId, userId),
        eq(subscriptions.status, subscription.status),
        eq(subscriptions.currentPeriodEnd, subscription.currentPeriodEnd),
        ...(options.renewalClaim ? [eq(subscriptions.renewalOrderId, options.renewalClaim)] : []),
      ))
      .returning();

    if (!updated) throw new Error("Subscription was renewed by another request");
    const statusXpAwarded = await grantStatusXp(
      userId,
      STATUS_XP_REWARDS.subscription,
      "subscription",
      charge.transactionId ?? `${subscription.id}:${periodEnd.toISOString()}`,
      "Renewed a creator subscription",
    );
    return {
      subscription: updated,
      coinsBalance: charge.balance,
      coinsRequired,
      statusXpAwarded: statusXpAwarded ? STATUS_XP_REWARDS.subscription : 0,
    };
  } catch (error) {
    if (charge.transactionId) {
      await refundFailedSubscription(userId, coinsRequired, charge.transactionId, subscription.id);
    }
    throw error;
  }
}
