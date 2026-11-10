import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { ppvUnlocks, statusXpLog } from "@/db/schema";

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const postId = new URL(req.url).searchParams.get("postId");
  if (!postId) return NextResponse.json({ error: "postId is required" }, { status: 400 });

  try {
    const [unlock] = await db.select({
      id: ppvUnlocks.id,
      paymentStatus: ppvUnlocks.paymentStatus,
    })
      .from(ppvUnlocks)
      .where(and(
        eq(ppvUnlocks.userId, session.user.id),
        eq(ppvUnlocks.postId, postId),
      ))
      .limit(1);

    if (unlock?.paymentStatus !== "completed") {
      return NextResponse.json({ statusXpAwarded: 0, pending: true });
    }

    const [xpLog] = await db.select({ amount: statusXpLog.amount })
      .from(statusXpLog)
      .where(and(
        eq(statusXpLog.userId, session.user.id),
        eq(statusXpLog.source, "ppv_purchase"),
        eq(statusXpLog.sourceRef, unlock.id),
      ))
      .limit(1);

    return NextResponse.json({
      statusXpAwarded: xpLog?.amount ?? 0,
      pending: !xpLog,
    });
  } catch (error) {
    console.error("[GET /api/checkout/ppv/status] Failed to read PPV reward status:", error);
    return NextResponse.json({ error: "Failed to read PPV reward status" }, { status: 500 });
  }
}
