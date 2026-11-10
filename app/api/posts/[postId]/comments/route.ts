// app/api/posts/comments/route.ts
// ─────────────────────────────────────────────────────────────────────────────
// Unified comments route. Accepts postId from ANY source so it works in both
// locations and with both client call styles:
//   GET  /api/posts/comments?postId=xxx          (feed CommentModal / PostDetailModal)
//   GET  /api/posts/[postId]/comments            (CommentSection — if file is moved)
//   POST /api/posts/comments { postId, content } (feed modals)
//   POST /api/posts/[postId]/comments { content }(CommentSection)
// Response includes BOTH shapes per comment:
//   nested: { id, content, createdAt, userId, isOwn, user: { name, username, avatarUrl } }
//   flat:   { created_at, user_name, username, avatar_url }
// ─────────────────────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { comments, posts, creators, agencies, notifications, user, profiles } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import { recordQuestAction } from "@/lib/quest-progress.service";
import { getEquippedBadgesByUser, type EquippedBadge } from "@/lib/equipped-badges.service";

// ─── Helper: resolve postId from params → query → body ───────────────────────
async function resolvePostId(
  req: NextRequest,
  ctx: { params?: Promise<{ postId?: string }> } | undefined,
  bodyPostId?: string | null
): Promise<string | null> {
  const routeParams = (await ctx?.params) ?? {};          // never throws if undefined
  const queryPostId = req.nextUrl.searchParams.get("postId");
  return bodyPostId ?? queryPostId ?? routeParams.postId ?? null;
}

// ─── Helper: shape a comment row for BOTH consumers ──────────────────────────
function shapeComment(row: {
  id: string;
  content: string;
  created_at: Date | string;
  user_id: string;
  user_name: string;
  username: string;
  avatar_url: string | null;
  equipped_badges: EquippedBadge[];
}, currentUserId: string | null) {
  return {
    // Nested shape — feed CommentModal / PostDetailModal
    id: row.id,
    content: row.content,
    createdAt: row.created_at,
    userId: row.user_id,
    isOwn: currentUserId ? row.user_id === currentUserId : false,
    user: {
      name: row.user_name,
      username: row.username,
      avatarUrl: row.avatar_url,
      equippedBadges: row.equipped_badges,
    },
    // Flat shape — legacy CommentSection
    created_at: row.created_at,
    user_id: row.user_id,
    user_name: row.user_name,
    username: row.username,
    avatar_url: row.avatar_url,
    equipped_badges: row.equipped_badges,
    equippedBadges: row.equipped_badges,
  };
}

// ─── POST — create a comment ─────────────────────────────────────────────────
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ postId: string }> }
) {
  const { session, error } = await assertRole(req, "user", "creator", "agency");
  if (error) return error;

  const body = await req.json().catch(() => ({}));

  // ✅ FIXED: postId can come from body, query string, OR route params
  const postId = await resolvePostId(req, ctx, body.postId ?? null);
  if (!postId) {
    return NextResponse.json({ error: "Missing postId" }, { status: 400 });
  }

  const content = body.content;
  if (!content || !content.trim()) {
    return NextResponse.json({ error: "Comment cannot be empty" }, { status: 400 });
  }

  // Insert comment
  const [comment] = await db
    .insert(comments)
    .values({
      postId,
      userId: session.user.id,
      content: content.trim(),
    })
    .returning();

  await recordQuestAction(session.user.id, "comment_post");

  // Update comment count
  await db
    .update(posts)
    .set({ commentCount: sql`comment_count + 1` })
    .where(eq(posts.id, postId));

  // Get commenter info for the notification body + response shape
  const [userInfo] = await db.select({
    user_name: user.name,
    username: sql<string>`COALESCE(${profiles.username}, substr(${user.email}, 1, instr(${user.email}, '@') - 1))`,
    avatar_url: sql<string | null>`COALESCE(${profiles.avatarUrl}, ${user.image})`,
  }).from(user)
    .leftJoin(profiles, eq(user.id, profiles.id))
    .where(eq(user.id, session.user.id))
    .limit(1);

  const commenterName = userInfo?.user_name ?? session.user.name;
  const commenterUsername = userInfo?.username ?? session.user.email.split("@")[0];
  const commenterAvatar = userInfo?.avatar_url ?? null;
  const equippedBadges = (await getEquippedBadgesByUser([session.user.id])).get(session.user.id) ?? [];

  // ── Notify creator (and agency) on new comment ────────────────────────────
  // Skip if the creator commented on their own post
  try {
    const post = await db.query.posts.findFirst({
      where: eq(posts.id, postId),
      columns: { creatorId: true, title: true, description: true },
    });
    if (post && post.creatorId !== session.user.id) {
      const creator = await db.query.creators.findFirst({
        where: eq(creators.id, post.creatorId),
        columns: { userId: true, agencyId: true },
      });
      if (creator) {
        const postLabel = post.title ?? post.description ?? "your post";
        const snippet =
          content.trim().length > 60 ? content.trim().slice(0, 60) + "…" : content.trim();
        const notifBase = {
          type: "new_comment" as const,
          priority: "medium" as const,
          title: `New comment on "${postLabel}"`,
          body: `${commenterName}: "${snippet}"`,
          icon: "💬",
          actionUrl: `/posts/${postId}`,
          actorId: session.user.id,
          actorName: commenterName,
          actorAvatar: commenterAvatar,
          entityId: postId,
          isRead: false,
          createdAt: new Date(),
        };
        // Notify the creator
        await db.insert(notifications).values({
          id: randomUUID(),
          userId: creator.userId,
          ...notifBase,
        });
        // Notify their agency if they have one
        if (creator.agencyId) {
          const agency = await db.query.agencies.findFirst({
            where: eq(agencies.id, creator.agencyId),
            columns: { userId: true },
          }).catch(() => null);
          if (agency) {
            await db.insert(notifications).values({
              id: randomUUID(),
              userId: agency.userId,
              ...notifBase,
            });
          }
        }
      }
    }
  } catch (e) {
    // Non-fatal
    console.error("[comments] notification error:", e);
  }

  return NextResponse.json({
    comment: shapeComment(
      {
        id: comment.id,
        content: comment.content,
        created_at: comment.createdAt,
        user_id: session.user.id,
        user_name: commenterName,
        username: commenterUsername,
        avatar_url: commenterAvatar,
        equipped_badges: equippedBadges,
      },
      session.user.id
    ),
  });
}

// ─── GET — list comments for a post ──────────────────────────────────────────
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ postId: string }> }
) {
  // ✅ FIXED: read postId from query string first, fall back to route params.
  // No destructuring of `await params` — that crashed when params was undefined
  // on the non-dynamic route.
  const postId = await resolvePostId(req, ctx, null);
  if (!postId) {
    return NextResponse.json(
      { comments: [], error: "Missing postId query parameter" },
      { status: 400 }
    );
  }

  // Optional session — used only to flag the caller's own comments (isOwn)
  const authed = await assertRole(req, "user", "creator", "agency");
  const currentUserId = authed.error ? null : authed.session.user.id;

  const commentsList = await db.select({
    id: comments.id,
    content: comments.content,
    created_at: comments.createdAt,
    user_id: comments.userId,
    user_name: user.name,
    username: sql<string>`COALESCE(${profiles.username}, substr(${user.email}, 1, instr(${user.email}, '@') - 1))`,
    avatar_url: sql<string | null>`COALESCE(${profiles.avatarUrl}, ${user.image})`,
  }).from(comments)
    .innerJoin(user, eq(comments.userId, user.id))
    .leftJoin(profiles, eq(user.id, profiles.id))
    .where(eq(comments.postId, postId))
    .orderBy(desc(comments.createdAt));
  const equippedBadges = await getEquippedBadgesByUser(commentsList.map((row) => row.user_id));

  return NextResponse.json({
    comments: commentsList.map((row) => shapeComment({
      ...row,
      equipped_badges: equippedBadges.get(row.user_id) ?? [],
    }, currentUserId)),
  });
}