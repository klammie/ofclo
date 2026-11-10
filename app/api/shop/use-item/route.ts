import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { openOwnedMysteryBox } from "@/lib/mystery-box.service";
import { db } from "@/db";
import { shopItems, userInventory } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { activateOwnedShopItem } from "@/lib/shop-boosters.service";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const inventoryId = Number.isInteger(body?.inventoryId) && body.inventoryId > 0
    ? body.inventoryId as number
    : undefined;
  const itemId = typeof body?.itemId === "string" ? body.itemId : undefined;
  if (inventoryId === undefined && !itemId) {
    return NextResponse.json({ error: "A valid inventoryId or itemId is required" }, { status: 400 });
  }

  try {
    if (inventoryId !== undefined) {
      const owned = await db.query.userInventory.findFirst({
        where: and(
          eq(userInventory.id, inventoryId),
          eq(userInventory.userId, session.user.id),
        ),
      });
      if (!owned || owned.quantity < 1) throw new Error("ITEM_NOT_OWNED");
      const item = await db.query.shopItems.findFirst({
        where: eq(shopItems.id, owned.itemId),
      });
      if (item?.type === "mystery_box") {
        const result = await openOwnedMysteryBox(session.user.id, inventoryId, undefined);
        return NextResponse.json(result);
      }

      const result = await activateOwnedShopItem(session.user.id, inventoryId);
      return NextResponse.json({ success: true, ...result });
    }

    const result = await openOwnedMysteryBox(session.user.id, undefined, itemId);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to open mystery box";
    const status = message === "BOX_NOT_OWNED" ? 404
      : message === "ITEM_NOT_OWNED" ? 404
      : message === "INVALID_BOX" ? 400
      : message === "NO_ELIGIBLE_CREATORS" ? 409
      : message === "NO_ACTIVE_SEASON" ? 409
      : message === "ITEM_NOT_USABLE" || message === "BOOSTER_NOT_CONFIGURED" ? 400
      : 500;
    if (status === 500) console.error("[POST /api/shop/use-item]", error);
    return NextResponse.json({
      error: message === "NO_ELIGIBLE_CREATORS"
        ? "No active creators are available at the eligible rarity tiers."
        : message === "NO_ACTIVE_SEASON"
          ? "Streak freezes can only be activated during an active Fan Pass season."
          : message === "BOOSTER_NOT_CONFIGURED"
            ? "This booster is missing its multiplier or duration configuration."
            : message === "ITEM_NOT_USABLE"
              ? "This item cannot be activated."
        : message,
    }, { status });
  }
}
