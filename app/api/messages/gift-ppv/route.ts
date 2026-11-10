import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { messages, ppvPurchases, shopItems, userInventory } from "@/db/schema";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { messageId, inventoryId } = body;
  if (typeof messageId !== "string" || !messageId || !Number.isSafeInteger(Number(inventoryId))) {
    return NextResponse.json({ error: "messageId and inventoryId are required" }, { status: 400 });
  }

  try {
    const [message] = await db.select()
      .from(messages)
      .where(and(
        eq(messages.id, messageId),
        eq(messages.toUserId, session.user.id),
        eq(messages.isPpv, true),
      ))
      .limit(1);
    if (!message) return NextResponse.json({ error: "PPV message not found" }, { status: 404 });

    const [purchase] = await db.select()
      .from(ppvPurchases)
      .where(and(
        eq(ppvPurchases.messageId, messageId),
        eq(ppvPurchases.userId, session.user.id),
      ))
      .limit(1);
    if (!purchase) return NextResponse.json({ error: "Unlock this PPV before sending a gift" }, { status: 409 });
    if (purchase.giftItemId) return NextResponse.json({ error: "A gift has already been sent for this PPV" }, { status: 409 });

    const [inventory] = await db.select()
      .from(userInventory)
      .where(and(
        eq(userInventory.id, Number(inventoryId)),
        eq(userInventory.userId, session.user.id),
        gt(userInventory.quantity, 0),
      ))
      .limit(1);
    if (!inventory) return NextResponse.json({ error: "Gift not found in your inventory" }, { status: 404 });

    const [item] = await db.select()
      .from(shopItems)
      .where(and(eq(shopItems.id, inventory.itemId), eq(shopItems.type, "gift")))
      .limit(1);
    if (!item) return NextResponse.json({ error: "This inventory item is not a gift" }, { status: 400 });

    const [decremented] = await db.update(userInventory)
      .set({
        quantity: sql`${userInventory.quantity} - 1`,
        updatedAt: new Date(),
      })
      .where(and(
        eq(userInventory.id, inventory.id),
        eq(userInventory.userId, session.user.id),
        gt(userInventory.quantity, 0),
      ))
      .returning({ quantity: userInventory.quantity });
    if (!decremented) return NextResponse.json({ error: "Gift is no longer available" }, { status: 409 });

    let updatedPurchase: { id: string } | undefined;
    try {
      [updatedPurchase] = await db.update(ppvPurchases)
        .set({
          giftItemId: item.id,
          giftName: item.name,
          giftIcon: item.icon,
          giftRarity: item.rarity,
        })
        .where(and(
          eq(ppvPurchases.id, purchase.id),
          isNull(ppvPurchases.giftItemId),
        ))
        .returning({ id: ppvPurchases.id });
    } catch (updateError) {
      await db.update(userInventory)
        .set({ quantity: sql`${userInventory.quantity} + 1`, updatedAt: new Date() })
        .where(eq(userInventory.id, inventory.id));
      throw updateError;
    }

    if (!updatedPurchase) {
      await db.update(userInventory)
        .set({ quantity: sql`${userInventory.quantity} + 1`, updatedAt: new Date() })
        .where(eq(userInventory.id, inventory.id));
      return NextResponse.json({ error: "A gift has already been sent for this PPV" }, { status: 409 });
    }

    if (decremented.quantity === 0) {
      try {
        await db.delete(userInventory)
          .where(and(eq(userInventory.id, inventory.id), eq(userInventory.quantity, 0)));
      } catch (cleanupError) {
        console.error("[POST /api/messages/gift-ppv] Gift sent, but empty inventory row cleanup failed:", cleanupError);
      }
    }

    return NextResponse.json({
      success: true,
      gift: { name: item.name, icon: item.icon, rarity: item.rarity },
    });
  } catch (error) {
    console.error("[POST /api/messages/gift-ppv]", error);
    return NextResponse.json({ error: "Failed to send gift" }, { status: 500 });
  }
}
