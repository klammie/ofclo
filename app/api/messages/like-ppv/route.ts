import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { messages, ppvPurchases } from "@/db/schema";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  if (typeof body.messageId !== "string" || !body.messageId || typeof body.liked !== "boolean") {
    return NextResponse.json({ error: "messageId and liked are required" }, { status: 400 });
  }

  try {
    const [message] = await db.select({ id: messages.id })
      .from(messages)
      .where(and(
        eq(messages.id, body.messageId),
        eq(messages.toUserId, session.user.id),
        eq(messages.isPpv, true),
      ))
      .limit(1);
    if (!message) return NextResponse.json({ error: "PPV message not found" }, { status: 404 });

    const [purchase] = await db.update(ppvPurchases)
      .set({ liked: body.liked })
      .where(and(
        eq(ppvPurchases.messageId, body.messageId),
        eq(ppvPurchases.userId, session.user.id),
      ))
      .returning({ liked: ppvPurchases.liked });
    if (!purchase) {
      return NextResponse.json({ error: "Unlock this PPV before liking it" }, { status: 409 });
    }

    return NextResponse.json({ liked: purchase.liked });
  } catch (error) {
    console.error("[POST /api/messages/like-ppv]", error);
    return NextResponse.json({ error: "Failed to update PPV like" }, { status: 500 });
  }
}
