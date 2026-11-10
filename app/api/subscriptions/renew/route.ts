// app/api/subscriptions/renew/route.ts
// Re-activates a cancelled subscription by setting status back to active
// and pushing nextBillingDate forward one month.

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  renewSubscriptionWithCoins,
  SubscriptionCoinError,
} from "@/lib/subscription-coin.service";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { subscriptionId } = await req.json().catch(() => ({}));
  if (!subscriptionId) return NextResponse.json({ error: "subscriptionId required" }, { status: 400 });

  try {
    const result = await renewSubscriptionWithCoins(session.user.id, subscriptionId);
    return NextResponse.json({
      success: true,
      message: `Subscription renewed for ${result.coinsRequired} coins.`,
      nextBillingDate: result.subscription.currentPeriodEnd.toISOString(),
      coinsBalance: result.coinsBalance,
      statusXpAwarded: result.statusXpAwarded,
    });
  } catch (error) {
    if (error instanceof SubscriptionCoinError) {
      return NextResponse.json({
        error: error.message,
        code: error.code,
        coinsRequired: error.coinsRequired,
      }, { status: error.status });
    }
    console.error("[POST /api/subscriptions/renew]", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to renew subscription" }, { status: 500 });
  }
}