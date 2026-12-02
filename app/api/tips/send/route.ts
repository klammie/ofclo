// app/api/tips/send/route.ts
import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import {
  creators,
  tips,
  userCoinBalance,
  userWallet,
  walletTransactions,
} from "@/db/schema";
import { and, eq, gte, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import { getUserCoinBalance } from "@/lib/shop.service";
import { recordQuestAction } from "@/lib/quest-progress.service";

export async function POST(req: NextRequest) {
  const { session, error } = await assertRole(req, "user", "creator", "agency");
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "A valid tip request is required" }, { status: 400 });
    }
    const { creatorId, message, postId, messageId } = body;
    const amountCoins = Number.isSafeInteger(body.amountCoins)
      ? body.amountCoins
      : Number.isFinite(Number(body.amountUsd ?? body.amount))
        ? Math.round(Number(body.amountUsd ?? body.amount) * 100)
        : NaN;

    if (typeof creatorId !== "string" || !creatorId || !Number.isSafeInteger(amountCoins) || amountCoins < 100) {
      return NextResponse.json(
        { error: "A creatorId and a tip of at least 100 coins are required" },
        { status: 400 },
      );
    }
    if (message != null && (typeof message !== "string" || message.length > 200)) {
      return NextResponse.json({ error: "Message must be 200 characters or fewer" }, { status: 400 });
    }
    if ((postId != null && typeof postId !== "string") || (messageId != null && typeof messageId !== "string")) {
      return NextResponse.json({ error: "Invalid tip context" }, { status: 400 });
    }

    const [creator] = await db
      .select({ id: creators.id, userId: creators.userId })
      .from(creators)
      .where(and(eq(creators.id, creatorId), eq(creators.isArchived, false)))
      .limit(1);
    if (!creator) return NextResponse.json({ error: "Creator not found" }, { status: 404 });
    if (creator.userId === session.user.id) {
      return NextResponse.json({ error: "You cannot tip yourself" }, { status: 400 });
    }

    const balance = await getUserCoinBalance(session.user.id);
    if (balance < amountCoins) {
      return NextResponse.json({
        error: `Insufficient coins. You need ${amountCoins} coins but have ${balance}.`,
        code: "INSUFFICIENT_COINS",
        coinsRequired: amountCoins,
        coinsBalance: balance,
      }, { status: 402 });
    }

    const [debit] = await db.update(userCoinBalance)
      .set({
        balance: sql`${userCoinBalance.balance} - ${amountCoins}`,
        lifetimeSpent: sql`${userCoinBalance.lifetimeSpent} + ${amountCoins}`,
        updatedAt: new Date(),
      })
      .where(and(
        eq(userCoinBalance.userId, session.user.id),
        gte(userCoinBalance.balance, amountCoins),
      ))
      .returning({ balance: userCoinBalance.balance });
    if (!debit) {
      return NextResponse.json({ error: "Insufficient coins", code: "INSUFFICIENT_COINS" }, { status: 402 });
    }

    let tip: typeof tips.$inferSelect;
    try {
      [tip] = await db.insert(tips).values({
        fromUserId: session.user.id,
        toCreatorId: creatorId,
        postId: postId ?? null,
        messageId: messageId ?? null,
        amount: (amountCoins / 100).toFixed(2),
        message: typeof message === "string" ? message.trim() || null : null,
        status: "completed",
      }).returning();
    } catch (tipError) {
      try {
        await db.update(userCoinBalance)
          .set({
            balance: sql`${userCoinBalance.balance} + ${amountCoins}`,
            lifetimeSpent: sql`MAX(0, ${userCoinBalance.lifetimeSpent} - ${amountCoins})`,
            updatedAt: new Date(),
          })
          .where(eq(userCoinBalance.userId, session.user.id));
      } catch (refundError) {
        console.error("[Send Tip] Failed to refund coins after tip creation failed:", refundError);
      }
      throw tipError;
    }

    try {
      await db.insert(userWallet)
        .values({
          userId: session.user.id,
          coinsBalance: debit.balance,
          lifetimeCoinsSpent: amountCoins,
        })
        .onConflictDoUpdate({
          target: userWallet.userId,
          set: {
            coinsBalance: debit.balance,
            lifetimeCoinsSpent: sql`${userWallet.lifetimeCoinsSpent} + ${amountCoins}`,
            updatedAt: new Date(),
          },
        });
    } catch (walletError) {
      console.error("[Send Tip] Failed to synchronize wallet coin balance:", walletError);
    }
    try {
      await db.insert(walletTransactions).values({
        id: randomUUID(),
        userId: session.user.id,
        type: "coin_spend",
        status: "completed",
        currency: "coins",
        amountCents: amountCoins,
        coinsAmount: amountCoins,
        description: `Tipped creator for ${amountCoins} coins`,
        linkedUserId: creator.userId,
        linkedEntityId: tip.id,
      });
    } catch (ledgerError) {
      console.error("[Send Tip] Failed to record wallet transaction:", ledgerError);
    }

    const questReward = await recordQuestAction(session.user.id, "tip_creator");

    return NextResponse.json({
      success: true,
      tip: {
        id: tip.id,
        amountCoins,
        amount: parseFloat(tip.amount),
        createdAt: tip.createdAt,
      },
      newBalance: debit.balance,
      statusXpAwarded: questReward.statusXpAwarded,
    });
  } catch (err) {
    console.error("[Send Tip] Error:", err);
    return NextResponse.json(
      { error: "Failed to send tip" },
      { status: 500 }
    );
  }
}