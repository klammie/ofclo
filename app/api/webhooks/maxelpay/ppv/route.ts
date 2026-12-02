import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { ppvUnlocks } from "@/db/schema";
import { grantStatusXp, STATUS_XP_REWARDS } from "@/lib/status-xp.service";
import { verifyMaxelPaySignature } from "@/lib/nowpayments";
import { recordQuestAction } from "@/lib/quest-progress.service";
import { safeJsonParse } from "@/lib/utils/safe-json";

function ack() {
  return NextResponse.json({ received: true });
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-nowpayments-sig")
    ?? req.headers.get("x-nowpayments-signature");

  const skipVerify = process.env.NOWPAYMENTS_SKIP_SIG_VERIFY === "true"
    && process.env.NODE_ENV !== "production";
  if (!skipVerify && !verifyMaxelPaySignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const payload = safeJsonParse(rawBody);
  if (!payload) {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const data = typeof (payload as Record<string, unknown>).data === "object" && (payload as Record<string, unknown>).data !== null
    ? (payload as Record<string, unknown>).data as Record<string, unknown>
    : payload as Record<string, unknown>;
  const orderId = (data as Record<string, unknown>).order_id ?? (data as Record<string, unknown>).orderId ?? (payload as Record<string, unknown>).order_id ?? (payload as Record<string, unknown>).orderId;
  const paymentStatus = (data as Record<string, unknown>).payment_status ?? (data as Record<string, unknown>).status ?? (payload as Record<string, unknown>).payment_status ?? (payload as Record<string, unknown>).status ?? (payload as Record<string, unknown>).event;

  if (typeof orderId !== "string") return ack();

  try {
    if (paymentStatus === "finished" || paymentStatus === "completed" || paymentStatus === "payment.completed") {
      const [unlock] = await db.update(ppvUnlocks)
        .set({ paymentStatus: "completed" })
        .where(and(
          eq(ppvUnlocks.maxelpayOrderId, orderId),
          eq(ppvUnlocks.paymentStatus, "initiated"),
        ))
        .returning({
          id: ppvUnlocks.id,
          userId: ppvUnlocks.userId,
          postId: ppvUnlocks.postId,
        });

      if (unlock) {
        await grantStatusXp(
          unlock.userId,
          STATUS_XP_REWARDS.ppvPurchase,
          "ppv_purchase",
          unlock.id,
          `Unlocked PPV post ${unlock.postId}`,
        );
        await recordQuestAction(unlock.userId, "purchase_ppv");
      }
    } else if (paymentStatus === "failed" || paymentStatus === "expired" || paymentStatus === "payment.failed" || paymentStatus === "payment.expired") {
      await db.update(ppvUnlocks)
        .set({ paymentStatus: paymentStatus.toString().includes("expired") ? "expired" : "failed" })
        .where(and(
          eq(ppvUnlocks.maxelpayOrderId, orderId),
          eq(ppvUnlocks.paymentStatus, "initiated"),
        ));
    }

    return ack();
  } catch (error) {
    console.error("[webhooks/maxelpay/ppv] Failed to process payment callback:", error);
    return NextResponse.json({ error: "Failed to process payment" }, { status: 500 });
  }
}
