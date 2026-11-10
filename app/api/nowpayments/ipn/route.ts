import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { eq, sql } from "drizzle-orm";
import { userWallet, userCoinBalance, walletTransactions, maxelpaySessions } from "@/db/schema";
import { verifyNowPaymentsSignature } from "@/lib/nowpayments";

function ack() {
  return NextResponse.json({ received: true }, { status: 200 });
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-nowpayments-sig") ?? req.headers.get("x-nowpayments-signature");

  const skipVerify = process.env.NOWPAYMENTS_SKIP_SIG_VERIFY === "true" && process.env.NODE_ENV !== "production";
  if (!skipVerify) {
    const isValid = verifyNowPaymentsSignature(rawBody, signature);
    if (!isValid) {
      console.error("[nowpayments/ipn] Invalid signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  } else {
    console.warn("[nowpayments/ipn] Signature verification skipped in dev mode");
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    console.error("[nowpayments/ipn] Failed to parse JSON body");
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const paymentStatus = payload.payment_status ?? payload.status ?? payload.event ?? "";
  const orderId = payload.order_id ?? payload.orderId ?? "";
  const paymentId = payload.payment_id ?? payload.id ?? "";
  const txHash = payload.transaction_hash ?? payload.tx_hash ?? payload.hash ?? null;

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

    if (paymentStatus === "finished" || paymentStatus === "completed" || payload.event === "payment.completed") {
      if (session.purpose === "coin_purchase" && session.linkedTxId) {
        const metadata = session.metadata ? JSON.parse(session.metadata) : {};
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
