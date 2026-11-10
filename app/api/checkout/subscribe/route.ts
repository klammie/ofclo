// app/api/checkout/subscribe/route.ts
// Uses getSessionForApiRoute() instead of getServerSession(authOptions)

import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    error: "Subscription checkout now uses coins. Send a POST request to /api/subscriptions/subscribe.",
    code: "COINS_REQUIRED",
  }, { status: 410 });
}