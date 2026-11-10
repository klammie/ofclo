import { NextRequest, NextResponse } from "next/server";
import { and, eq, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { renewSubscriptionWithCoins } from "@/lib/subscription-coin.service";

const CRON_SECRET = process.env.CRON_SECRET;

export async function GET(req: NextRequest) {
  const authorization = req.headers.get("authorization");
  if (
    !CRON_SECRET ||
    (req.headers.get("x-cron-secret") !== CRON_SECRET && authorization !== `Bearer ${CRON_SECRET}`)
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const in48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const expiringSubs = await db.select()
    .from(subscriptions)
    .where(and(
      eq(subscriptions.status, "active"),
      lte(subscriptions.currentPeriodEnd, in48Hours),
      gte(subscriptions.currentPeriodEnd, now),
      isNull(subscriptions.renewalOrderId),
    ));

  let renewed = 0;
  let failed = 0;
  let insufficientCoins = 0;

  for (const subscription of expiringSubs) {
    const claim = `coins_${subscription.id}_${now.getTime()}`;
    const [claimed] = await db.update(subscriptions)
      .set({ renewalOrderId: claim, updatedAt: new Date() })
      .where(and(
        eq(subscriptions.id, subscription.id),
        eq(subscriptions.status, "active"),
        isNull(subscriptions.renewalOrderId),
        eq(subscriptions.currentPeriodEnd, subscription.currentPeriodEnd),
      ))
      .returning({ id: subscriptions.id });

    if (!claimed) continue;

    try {
      await renewSubscriptionWithCoins(subscription.userId, subscription.id, {
        allowActive: true,
        renewalClaim: claim,
      });
      renewed++;
    } catch (error) {
      await db.update(subscriptions)
        .set({ renewalOrderId: null, updatedAt: new Date() })
        .where(and(
          eq(subscriptions.id, subscription.id),
          eq(subscriptions.renewalOrderId, claim),
        ));
      if (error instanceof Error && error.message.includes("Not enough coins")) {
        insufficientCoins++;
      } else {
        console.error(`[Coin renewal] Failed for subscription ${subscription.id}:`, error);
        failed++;
      }
    }
  }

  const expired = await db.update(subscriptions)
    .set({ status: "expired", updatedAt: new Date() })
    .where(and(
      eq(subscriptions.status, "active"),
      lte(subscriptions.currentPeriodEnd, now),
      isNull(subscriptions.renewalOrderId),
    ))
    .returning({ id: subscriptions.id });

  return NextResponse.json({
    renewed,
    insufficientCoins,
    failed,
    expired: expired.length,
    total: expiringSubs.length,
  });
}
