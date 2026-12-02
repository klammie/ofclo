import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { eq, sql } from "drizzle-orm";
import { userWallet, userCoinBalance, walletTransactions, maxelpaySessions } from "@/db/schema";
import { verifyNowPaymentsSignature } from "@/lib/nowpayments";
import { safeJsonParse } from "@/lib/utils/safe-json";

function ack() {
  return NextResponse.json({ received: true }, { status: 200 });
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-nowpayments-sig") ?? req.headers.get("x-nowpayments-signature");

if (process.env.NODE_ENV === "production") {
  const isValid = verifyNowPaymentsSignature(rawBody, signature);
  if (!isValid) {
    console.error("[nowpayments/ipn] Invalid signature");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  } else {
    console.warn("[nowpayments/ipn] Signature verification skipped in dev mode");
  }

  const payload = safeJsonParse(rawBody);
  if (!payload) {
    console.error("[nowpayments/ipn] Failed to parse JSON body");
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const paymentStatus = (payload as Record<string, unknown>).payment_status ?? (payload as Record<string, unknown>).status ?? (payload as Record<string, unknown>).event ?? "";
  const orderIdValue = (payload as Record<string, unknown>).order_id ?? (payload as Record<string, unknown>).orderId ?? "";
  const paymentIdValue = (payload as Record<string, unknown>).payment_id ?? (payload as Record<string, unknown>).id ?? "";
  const orderId = typeof orderIdValue === "string" ? orderIdValue : String(orderIdValue);
  const paymentId = typeof paymentIdValue === "string" ? paymentIdValue : String(paymentIdValue);
  const txHashValue = (payload as Record<string, unknown>).transaction_hash ?? (payload as Record<string, unknown>).tx_hash ?? (payload as Record<string, unknown>).hash;
  const txHash = typeof txHashValue === "string" ? txHashValue : null;

  if (!orderId && !paymentId) {
    return ack();
  }

  try {
    const session = await db.query.maxelpaySessions.findFirst({
      where: eq(maxelpaySessions.orderId, orderId || paymentId),
    });

    if (!session) {
      console.warn(`[nowpayments/ipn] Unknown orderId=${orderId} paymentId=${paymentId} — acking`);
      return ack();
    }

    if (session.status === "paid") {
      return ack();
    }

    if (paymentStatus === "finished" || paymentStatus === "completed" || (payload as Record<string, unknown>).event === "payment.completed") {
      if (session.purpose === "coin_purchase" && session.linkedTxId) {
        const metadata = session.metadata ? safeJsonParse(session.metadata, {}) as Record<string, unknown> : {};
        const totalCoins = Number(metadata.totalCoins ?? 0);
        const existingCoinBalance = await db.query.userCoinBalance.findFirst({
          where: eq(userCoinBalance.userId, session.userId),
        });

        await Promise.all([
          db.update(maxelpaySessions)
            .set({ status: "paid", updatedAt: new Date() })
            .where(eq(maxelpaySessions.id, session.id)),
          db.update(walletTransactions)
            .set({
              status: "completed",
              externalTxId: paymentId || txHash || session.sessionId,
              updatedAt: new Date(),
            })
            .where(eq(walletTransactions.id, session.linkedTxId)),
          ...(totalCoins > 0 ? [
            db.update(userWallet)
              .set({
                coinsBalance: sql`${userWallet.coinsBalance} + ${totalCoins}`,
                lifetimeCoinsEarned: sql`${userWallet.lifetimeCoinsEarned} + ${totalCoins}`,
                lifetimeSpent: sql`${userWallet.lifetimeSpent} + ${session.amountCents}`,
                updatedAt: new Date(),
              })
              .where(eq(userWallet.userId, session.userId)),
            existingCoinBalance
              ? db.update(userCoinBalance)
                  .set({
                    balance: sql`${userCoinBalance.balance} + ${totalCoins}`,
                    lifetimeEarned: sql`${userCoinBalance.lifetimeEarned} + ${totalCoins}`,
                    updatedAt: new Date(),
                  })
                  .where(eq(userCoinBalance.userId, session.userId))
              : db.insert(userCoinBalance).values({
                  userId: session.userId,
                  balance: totalCoins,
                  lifetimeEarned: totalCoins,
                  lifetimeSpent: 0,
                  updatedAt: new Date(),
                }),
          ] : []),
        ]);

        console.log(`[nowpayments/ipn] Coin purchase credited: +${totalCoins} coins user=${session.userId}`);
      } else if (session.purpose === "deposit") {
        await Promise.all([
          db.update(maxelpaySessions)
            .set({ status: "paid", updatedAt: new Date() })
            .where(eq(maxelpaySessions.id, session.id)),
          db.update(walletTransactions)
            .set({
              status: "completed",
              externalTxId: paymentId || txHash || session.sessionId,
              updatedAt: new Date(),
            })
            .where(eq(walletTransactions.id, session.linkedTxId ?? "")),
          db.update(userWallet)
            .set({
              usdBalance: sql`${userWallet.usdBalance} + ${session.amountCents}`,
              lifetimeDeposited: sql`${userWallet.lifetimeDeposited} + ${session.amountCents}`,
              updatedAt: new Date(),
            })
            .where(eq(userWallet.userId, session.userId)),
        ]);

        console.log(`[nowpayments/ipn] Deposit credited: +$${(session.amountCents / 100).toFixed(2)} user=${session.userId}`);
      }
    }

    return ack();
  } catch (error: any) {
    console.error("[nowpayments/ipn] ERROR:", error?.message ?? error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
