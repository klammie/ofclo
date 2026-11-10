// app/api/subscriptions/checkout/route.ts
// New route — creates a NowPayments session for a subscription instead of
// the instant "active" insert your current /subscribe route does.
import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    error: "Subscription checkout now uses coins. Send a POST request to /api/subscriptions/subscribe.",
    code: "COINS_REQUIRED",
  }, { status: 410 });
}