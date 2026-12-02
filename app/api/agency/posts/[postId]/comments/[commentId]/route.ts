import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql, isNull } from "drizzle-orm";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { agencies, agencyCreators, comments, posts } from "@/db/schema";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string; commentId: string }> }
) {
  const { session, error } = await assertRole(req, "agency");
  if (error) return error;

  try {
    const { postId, commentId } = await params;
    const [post] = await db
      .select({ creatorId: posts.creatorId })
      .from(posts)
      .where(eq(posts.id, postId))
      .limit(1);

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const [agency] = await db
      .select({ id: agencies.id })
      .from(agencies)
      .where(eq(agencies.userId, session.user.id))
      .limit(1);

    if (!agency) {
      return NextResponse.json({ error: "Agency not found" }, { status: 404 });
    }

    const [relationship] = await db
      .select({ id: agencyCreators.id })
      .from(agencyCreators)
      .where(and(
        eq(agencyCreators.agencyId, agency.id),
        eq(agencyCreators.creatorId, post.creatorId),
        isNull(agencyCreators.archivedAt),
      ))
      .limit(1);

    if (!relationship) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const [deletedComment] = await db
      .delete(comments)
      .where(and(eq(comments.id, commentId), eq(comments.postId, postId)))
      .returning({ id: comments.id });

    if (!deletedComment) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    await db
      .update(posts)
      .set({ commentCount: sql`MAX(0, ${posts.commentCount} - 1)` })
      .where(eq(posts.id, postId));

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[Delete Agency Comment] Error:", err);
    return NextResponse.json({ error: "Failed to delete comment" }, { status: 500 });
  }
}
