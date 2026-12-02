// app/api/agency/creators/[creatorId]/update-pricing/route.ts
import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { creators, agencies, agencyCreators } from "@/db/schema";
import { eq, and, isNull } from "drizzle-orm";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ creatorId: string }> }
) {
  const { session, error } = await assertRole(req, "agency");
  if (error) return error;

  try {
    const { creatorId } = await params;
    const { standardPrice, vipPrice } = await req.json();
    const standardCoins = Number(standardPrice);
    const vipCoins = Number(vipPrice);
    if (
      !Number.isSafeInteger(standardCoins) || standardCoins < 0 ||
      !Number.isSafeInteger(vipCoins) || vipCoins < 0
    ) {
      return NextResponse.json({ error: "Subscription prices must be non-negative whole coins" }, { status: 400 });
    }

    // Verify agency manages this creator
    const [agency] = await db
      .select()
      .from(agencies)
      .where(eq(agencies.userId, session.user.id))
      .limit(1);

    if (!agency) {
      return NextResponse.json({ error: "Agency not found" }, { status: 404 });
    }

    const [relationship] = await db
      .select()
      .from(agencyCreators)
      .where(
        and(
          eq(agencyCreators.agencyId, agency.id),
          eq(agencyCreators.creatorId, creatorId),
          isNull(agencyCreators.archivedAt),
        )
      )
      .limit(1);

    if (!relationship) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Update pricing
    await db
      .update(creators)
      .set({
        standardPrice: standardCoins,
        vipPrice: (vipCoins / 100).toFixed(2),
      })
      .where(eq(creators.id, creatorId));

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[Update Pricing] Error:", err);
    return NextResponse.json({ error: "Failed to update pricing" }, { status: 500 });
  }
}