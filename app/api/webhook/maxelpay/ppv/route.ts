// app/api/webhooks/nowpayments/ppv/route.ts
// This webhook is no longer used since PPV now uses coins directly
// Keeping for backwards compatibility in case old webhooks are still being sent

import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  // PPV now uses coins directly
  // This webhook is deprecated but kept to return success for any legacy requests
  return NextResponse.json({ received: true, deprecated: true });
}