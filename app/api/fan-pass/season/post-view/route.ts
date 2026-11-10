import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { creators, posts, ppvUnlocks, subscriptions, userQuestPostViews } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { recordQuestAction } from "@/lib/quest-progress.service";
import { todayKey } from "@/lib/season-quest-rotation";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "user") {
    return NextResponse.json({ error: "Only fans can earn post-view quest progress" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  if (typeof body.postId !== "string" || !body.postId) {
    return NextResponse.json({ error: "postId required" }, { status: 400 });
  }

  try {
    const [post] = await db.select({
      id: posts.id,
      creatorId: posts.creatorId,
      isLocked: posts.isLocked,
      status: posts.status,
    })
      .from(posts)
      .where(eq(posts.id, body.postId))
      .limit(1);

    if (!post || post.status !== "published") {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const [creator] = await db.select({ userId: creators.userId })
      .from(creators)
      .where(eq(creators.id, post.creatorId))
      .limit(1);

    if (!creator || creator.userId === session.user.id) {
      return NextResponse.json({ tracked: false });
    }

    if (post.isLocked) {
      const [subscription] = await db.select({ id: subscriptions.id })
        .from(subscriptions)
        .where(and(
          eq(subscriptions.userId, session.user.id),
          eq(subscriptions.creatorId, post.creatorId),
          eq(subscriptions.status, "active"),
        ))
        .limit(1);
      const [unlock] = await db.select({ id: ppvUnlocks.id })
        .from(ppvUnlocks)
        .where(and(
          eq(ppvUnlocks.userId, session.user.id),
          eq(ppvUnlocks.postId, post.id),
          eq(ppvUnlocks.paymentStatus, "completed"),
        ))
        .limit(1);

      if (!subscription && !unlock) {
        return NextResponse.json({ error: "Post is locked" }, { status: 403 });
      }
    }

    const [view] = await db.insert(userQuestPostViews)
      .values({
        userId: session.user.id,
        postId: post.id,
        resetKey: todayKey(),
      })
      .onConflictDoNothing()
      .returning({ id: userQuestPostViews.id });

    if (!view) return NextResponse.json({ tracked: false });

    const progress = await recordQuestAction(session.user.id, "view_post");
    return NextResponse.json({
      tracked: true,
      completed: progress.completed,
      statusXpAwarded: progress.statusXpAwarded,
    });
  } catch (error) {
    console.error("[POST /api/fan-pass/season/post-view]", error);
    return NextResponse.json({ error: "Failed to track post view" }, { status: 500 });
  }
}
