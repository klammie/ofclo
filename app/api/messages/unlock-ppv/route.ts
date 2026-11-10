// app/api/messages/unlock-ppv/route.ts
import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { ppvPurchases, messages, userCoinBalance, userWallet, walletTransactions } from "@/db/schema";
import { and, eq, gte, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import { getUserCoinBalance } from "@/lib/shop.service";
import { grantStatusXp, STATUS_XP_REWARDS } from "@/lib/status-xp.service";
import { recordQuestAction } from "@/lib/quest-progress.service";

export async function POST(req: NextRequest) {
  const { session, error } = await assertRole(req, "user", "creator");
  if (error) return error;

  try {
    const { messageId } = await req.json();
    if (typeof messageId !== "string" || !messageId) {
      return NextResponse.json({ error: "messageId is required" }, { status: 400 });
    }

    // Get message details
    const [message] = await db
      .select()
      .from(messages)
      .where(eq(messages.id, messageId))
      .limit(1);

    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    if (!message.isPpv || message.toUserId !== session.user.id) {
      return NextResponse.json({ error: "Not a PPV message" }, { status: 400 });
    }

    const priceCents = Math.round(Number(message.ppvPrice) * 100);
    if (!Number.isSafeInteger(priceCents) || priceCents <= 0) {
      return NextResponse.json({ error: "Invalid PPV price" }, { status: 400 });
    }
    const coinsRequired = priceCents;

    const [existing] = await db
      .select()
      .from(ppvPurchases)
      .where(and(
        eq(ppvPurchases.messageId, messageId),
        eq(ppvPurchases.userId, session.user.id),
      ))
      .limit(1);

    if (existing) {
      return NextResponse.json({
        unlocked: true,
        coinsRequired,
        mediaUrl: message.mediaUrl,
        gift: existing.giftName ? {
          name: existing.giftName,
          icon: existing.giftIcon ?? "",
          rarity: existing.giftRarity ?? "common",
        } : null,
      });
    }

    const currentBalance = await getUserCoinBalance(session.user.id);
    if (currentBalance < coinsRequired) {
      return NextResponse.json({
        error: "Insufficient coins",
        code: "INSUFFICIENT_COINS",
        coinsRequired,
        coinsBalance: currentBalance,
      }, { status: 402 });
    }

    const [debit] = await db.update(userCoinBalance)
      .set({
        balance: sql`${userCoinBalance.balance} - ${coinsRequired}`,
        lifetimeSpent: sql`${userCoinBalance.lifetimeSpent} + ${coinsRequired}`,
        updatedAt: new Date(),
      })
      .where(and(
        eq(userCoinBalance.userId, session.user.id),
        gte(userCoinBalance.balance, coinsRequired),
      ))
      .returning({ balance: userCoinBalance.balance });

    if (!debit) {
      return NextResponse.json({ error: "Insufficient coins", code: "INSUFFICIENT_COINS" }, { status: 402 });
    }

    let purchase: { id: string } | undefined;
    try {
      [purchase] = await db.insert(ppvPurchases).values({
        messageId,
        userId: session.user.id,
        pricePaid: message.ppvPrice!,
      }).onConflictDoNothing().returning({ id: ppvPurchases.id });
    } catch (purchaseError) {
      await db.update(userCoinBalance)
        .set({
          balance: sql`${userCoinBalance.balance} + ${coinsRequired}`,
          lifetimeSpent: sql`MAX(0, ${userCoinBalance.lifetimeSpent} - ${coinsRequired})`,
          updatedAt: new Date(),
        })
        .where(eq(userCoinBalance.userId, session.user.id));
      throw purchaseError;
    }

    if (!purchase) {
      await db.update(userCoinBalance)
        .set({
          balance: sql`${userCoinBalance.balance} + ${coinsRequired}`,
          lifetimeSpent: sql`MAX(0, ${userCoinBalance.lifetimeSpent} - ${coinsRequired})`,
          updatedAt: new Date(),
        })
        .where(eq(userCoinBalance.userId, session.user.id));
    } else {
      try {
        await db.insert(userWallet)
          .values({
            userId: session.user.id,
            coinsBalance: debit.balance,
            lifetimeCoinsSpent: coinsRequired,
          })
          .onConflictDoUpdate({
            target: userWallet.userId,
            set: {
              coinsBalance: debit.balance,
              lifetimeCoinsSpent: sql`${userWallet.lifetimeCoinsSpent} + ${coinsRequired}`,
              updatedAt: new Date(),
            },
          });
      } catch (walletError) {
        console.error("[Unlock PPV] Failed to synchronize wallet coin balance:", walletError);
      }

      try {
        await db.insert(walletTransactions).values({
          id: randomUUID(),
          userId: session.user.id,
          type: "coin_spend",
          status: "completed",
          currency: "coins",
          amountCents: priceCents,
          coinsAmount: coinsRequired,
          description: `Unlocked message PPV for ${coinsRequired} coins`,
          linkedUserId: message.fromUserId,
          linkedEntityId: messageId,
        });
      } catch (ledgerError) {
        console.error("[Unlock PPV] Failed to record wallet transaction:", ledgerError);
      }
    }

    const statusXpAwarded = purchase
      && await grantStatusXp(
        session.user.id,
        STATUS_XP_REWARDS.ppvPurchase,
        "ppv_purchase",
        purchase.id,
        "Unlocked a PPV message",
      );
    if (purchase) {
      await recordQuestAction(session.user.id, "purchase_ppv");
    }

    return NextResponse.json({
      unlocked: true,
      coinsRequired,
      coinsBalance: purchase ? debit.balance : currentBalance,
      mediaUrl: message.mediaUrl,
      statusXpAwarded: statusXpAwarded ? STATUS_XP_REWARDS.ppvPurchase : 0,
    });
  } catch (err) {
    console.error("[Unlock PPV] Error:", err);
    return NextResponse.json({ error: "Failed to unlock" }, { status: 500 });
  }
}