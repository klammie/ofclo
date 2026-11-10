import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { subscriptions } from "@/db/schema";
import { verifyWebhookSignature, type MaxelPayWebhookEvent } from "@/lib/nowpayments";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-nowpayments-sig") ?? "";
  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: MaxelPayWebhookEvent;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (typeof event.orderId === "string") {
    const [subscription] = await db.select()
      .from(subscriptions)
      .where(eq(subscriptions.maxelpayOrderId, event.orderId))
      .limit(1);

    if (subscription?.paymentStatus === "initiated") {
      await db.update(subscriptions)
        .set({
          paymentStatus: "failed",
          status: "cancelled",
          cancelledAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(subscriptions.id, subscription.id));
    }
  }

  return NextResponse.json({ received: true });
}
