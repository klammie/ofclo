import { NextRequest, NextResponse } from "next/server";
import { and, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { fanPassSeasons } from "@/db/schema";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || req.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();

  try {
    const endedSeasons = await db
      .update(fanPassSeasons)
      .set({ status: "ended", updatedAt: now })
      .where(
        and(
          eq(fanPassSeasons.status, "active"),
          lte(fanPassSeasons.endDate, now),
        ),
      )
      .returning({ id: fanPassSeasons.id });

    console.info(`[cron/end-fan-pass-seasons] ended=${endedSeasons.length}`);
    return NextResponse.json({
      success: true,
      ended: endedSeasons.length,
      timestamp: now.toISOString(),
    });
  } catch (error) {
    console.error("[cron/end-fan-pass-seasons] Failed to end expired seasons:", error);
    return NextResponse.json({ error: "Failed to end expired seasons" }, { status: 500 });
  }
}
