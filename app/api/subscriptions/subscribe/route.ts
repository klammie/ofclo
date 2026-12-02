import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  subscribeWithCoins,
  SubscriptionCoinError,
} from "@/lib/subscription-coin.service";
import { recordQuestAction } from "@/lib/quest-progress.service";
import { type CreatorSubscriptionPlan } from "@/lib/creator-subscription-pricing";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { creatorId, tier, plan } = body;
  if (typeof creatorId !== "string" || !creatorId || (tier !== "standard" && tier !== "vip")) {
    return NextResponse.json({ error: "A valid creatorId and tier are required" }, { status: 400 });
  }
  if (plan && !["monthly", "tri_monthly", "yearly"].includes(plan)) {
    return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  }

  try {
    const result = await subscribeWithCoins(
      session.user.id,
      creatorId,
      tier,
      plan as CreatorSubscriptionPlan | undefined,
    );
    await recordQuestAction(session.user.id, "subscribe");
    return NextResponse.json({
      success: true,
      subscription: result.subscription,
      pricing: result.pricing,
      coinsBalance: result.coinsBalance,
      statusXpAwarded: result.statusXpAwarded,
      message: result.pricing.discountApplied
        ? `Subscribed for ${result.pricing.finalPrice} coins/month (${result.pricing.discountPct}% Fan Pass VIP discount applied).`
        : `Subscribed for ${result.pricing.finalPrice} coins/month.`,
    });
  } catch (error) {
    if (error instanceof SubscriptionCoinError) {
      return NextResponse.json({
        error: error.message,
        code: error.code,
        ...(error.code === "INSUFFICIENT_COINS" ? {
          coinsRequired: error.coinsRequired,
        } : {}),
      }, { status: error.status });
    }
    console.error("[POST /api/subscriptions/subscribe]", error);
    return NextResponse.json({ error: "Failed to subscribe" }, { status: 500 });
  }
}
