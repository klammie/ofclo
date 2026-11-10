import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  purchaseFanPassVipWithCoins,
  FanPassVipCoinError,
} from "@/lib/fanpass-vip-coin.service";
import { FAN_PASS_VIP_PLANS } from "@/lib/fanpass-vip-pricing";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { seasonId, plan } = body;
  if (typeof seasonId !== "number" || seasonId <= 0) {
    return NextResponse.json({ error: "A valid seasonId is required" }, { status: 400 });
  }
  const selectedPlan = FAN_PASS_VIP_PLANS.find((item) => item.id === plan);
  if (!selectedPlan) {
    return NextResponse.json({ error: "A valid Fan Pass VIP plan is required" }, { status: 400 });
  }

  try {
    const result = await purchaseFanPassVipWithCoins(session.user.id, seasonId, selectedPlan.id);
    return NextResponse.json({
      success: true,
      coinsBalance: result.coinsBalance,
      price: result.price,
      expiresAt: result.expiresAt,
      plan: result.plan,
      transactionId: result.transactionId,
      message: `Fan Pass VIP purchased for ${result.price} coins!`,
    });
  } catch (error) {
    if (error instanceof FanPassVipCoinError) {
      return NextResponse.json({
        error: error.message,
        code: error.code,
        ...(error.code === "INSUFFICIENT_COINS" ? {
          coinsRequired: error.coinsRequired,
        } : {}),
      }, { status: error.status });
    }
    console.error("[POST /api/fan-pass/vip/purchase]", error);
    return NextResponse.json({ error: "Failed to purchase Fan Pass VIP" }, { status: 500 });
  }
}
