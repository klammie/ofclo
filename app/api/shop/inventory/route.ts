// app/api/shop/inventory/route.ts
// GET — returns all items in the current user's inventory
// joined with shop_items for display metadata

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { userInventory, shopItems } from "@/db/schema";
import { and, eq, desc, gt, inArray, ne, or } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rows = await db
      .select({
        // inventory row
        inventoryId:  userInventory.id,
        quantity:     userInventory.quantity,
        acquiredAt:   userInventory.purchasedAt,
        isEquipped:   userInventory.isEquipped,
        source:       userInventory.source,          // "purchased" | "mystery_box" | "fan_pass" | "quest"
        // item metadata from shop_items
        itemId:       shopItems.id,
        name:         shopItems.name,
        description:  shopItems.description,
        icon:         shopItems.icon,
        rarity:       shopItems.rarity,
        type:         shopItems.type,
        coinPrice:    shopItems.coinPrice,
        boosterMultiplier:    shopItems.boosterMultiplier,
        boosterDurationHours: shopItems.boosterDurationHours,
        boosterActiveUntil:   userInventory.boosterActiveUntil,
      })
      .from(userInventory)
      .innerJoin(shopItems, eq(shopItems.id, userInventory.itemId))
      .where(and(
        eq(userInventory.userId, session.user.id),
        or(
          gt(userInventory.quantity, 0),
          gt(userInventory.boosterActiveUntil, new Date()),
        ),
      ))
      .orderBy(desc(userInventory.purchasedAt));

    return NextResponse.json({ items: rows });
  } catch (e: any) {
    console.error("[GET /api/shop/inventory]", e?.message ?? e);
    return NextResponse.json({ error: "Failed to load inventory" }, { status: 500 });
  }
}

// POST — equip/unequip an item (for badges, frames, titles)
export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const inventoryId = Number.isInteger(body.inventoryId) && body.inventoryId > 0
    ? body.inventoryId as number
    : undefined;
  const equip = body.equip;
  if (inventoryId === undefined || typeof equip !== "boolean") {
    return NextResponse.json({ error: "A valid inventoryId and equip value are required" }, { status: 400 });
  }

  try {
    // Verify ownership
    const item = await db.query.userInventory.findFirst({
      where: (t, { and, eq }) => and(
        eq(t.id,     inventoryId),
        eq(t.userId, session.user.id),
      ),
    });
    if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });

    const catalogItem = await db.query.shopItems.findFirst({
      where: eq(shopItems.id, item.itemId),
      columns: { type: true },
    });

    if (equip && catalogItem?.type === "badge") {
      const otherEquippedBadges = await db
        .select({ id: userInventory.id })
        .from(userInventory)
        .innerJoin(shopItems, eq(shopItems.id, userInventory.itemId))
        .where(and(
          eq(userInventory.userId, session.user.id),
          eq(userInventory.isEquipped, true),
          eq(shopItems.type, "badge"),
          ne(userInventory.id, inventoryId),
        ));

      if (otherEquippedBadges.length > 0) {
        await db
          .update(userInventory)
          .set({ isEquipped: false, updatedAt: new Date() })
          .where(inArray(userInventory.id, otherEquippedBadges.map(({ id }) => id)));
      }
    }

    await db
      .update(userInventory)
      .set({ isEquipped: equip, updatedAt: new Date() })
      .where(eq(userInventory.id, inventoryId));

    return NextResponse.json({ success: true, isEquipped: equip });
  } catch (e: any) {
    console.error("[POST /api/shop/inventory]", e?.message ?? e);
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 });
  }
}