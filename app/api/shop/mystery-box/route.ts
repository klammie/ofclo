// app/api/shop/mystery-box/route.ts

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { openMysteryBox } from "@/lib/mystery-box.service";
import type { MysteryBoxType } from "@/lib/types";
import { recordQuestAction } from "@/lib/quest-progress.service";

const VALID_BOX_TYPES: MysteryBoxType[] = ["creator", "gifts_badges", "boosters"];

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const boxId = typeof body?.boxId === "string" ? body.boxId : undefined;
  const boxType = typeof body?.boxType === "string" ? body.boxType : undefined;
  const requestedBox = boxId ?? (
    boxType && VALID_BOX_TYPES.includes(boxType as MysteryBoxType) ? boxType : undefined
  );

  if (!requestedBox) {
    return NextResponse.json(
      { error: "Invalid box. Provide a valid box ID or one of: creator, gifts_badges, boosters" },
      { status: 400 }
    );
  }

  try {
    const result = await openMysteryBox(session.user.id, requestedBox);
    await recordQuestAction(session.user.id, "open_mystery_box");
    return NextResponse.json(result);
  } catch (e: any) {
    const statusMap: Record<string, number> = {
      INSUFFICIENT_COINS: 402,
      INVALID_BOX:        400,
      NO_ELIGIBLE_CREATORS: 409,
    };
    const message = e instanceof Error ? e.message : "Failed to open mystery box";
    return NextResponse.json(
      {
        error: message === "NO_ELIGIBLE_CREATORS"
          ? "No active creators are available at the eligible rarity tiers."
          : message,
        success: false,
      },
      { status: statusMap[message] ?? 500 }
    );
  }
}