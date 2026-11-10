// app/api/webhooks/nowpayments/tip/route.ts
// This webhook is no longer used since tips now use coins directly
// Keeping for backwards compatibility in case old webhooks are still being sent

import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  // Tips now use coins directly via /api/checkout/tip
  // This webhook is deprecated but kept to return success for any legacy requests
  return NextResponse.json({ received: true, deprecated: true });
}