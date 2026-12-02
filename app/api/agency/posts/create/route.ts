import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { posts, postMedia, scheduledPosts, agencyCreators, agencies } from "@/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import { randomUUID } from "crypto";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const {
    creatorId, title, description, mediaType, mediaUrl, mediaItems,
    thumbnailUrl, duration, isLocked, ppvPrice, status, scheduledFor,
  } = body;

  const items = Array.isArray(mediaItems) && mediaItems.length > 0
    ? mediaItems
    : mediaUrl && mediaType
      ? [{ mediaUrl, mediaType, thumbnailUrl, duration }]
      : [];
  if (!creatorId || items.length === 0 || items.length > 10) {
    return NextResponse.json(
      { error: "creatorId and between 1 and 10 media items are required" },
      { status: 400 }
    );
  }

  const validItems = items.every((item: any) =>
    item &&
    typeof item.mediaUrl === "string" &&
    item.mediaUrl.length > 0 &&
    (item.mediaType === "image" || item.mediaType === "video") &&
    (item.thumbnailUrl == null || typeof item.thumbnailUrl === "string") &&
    (item.duration == null || (typeof item.duration === "number" && Number.isFinite(item.duration)))
  );
  if (!validItems) {
    return NextResponse.json({ error: "One or more media items are invalid" }, { status: 400 });
  }
  const cover = items[0];

  // Verify this agency manages this creator
  const [agency] = await db.select().from(agencies).where(eq(agencies.userId, session.user.id)).limit(1);
  if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 403 });

  const [rel] = await db.select().from(agencyCreators)
    .where(and(
      eq(agencyCreators.agencyId, agency.id),
      eq(agencyCreators.creatorId, creatorId),
      isNull(agencyCreators.archivedAt),
    ))
    .limit(1);
  if (!rel) return NextResponse.json({ error: "You do not manage this creator" }, { status: 403 });

  try {
    const postStatus = status ?? "published";
    const scheduledDate = scheduledFor ? new Date(scheduledFor) : null;
    if (
      postStatus === "scheduled" &&
      (!scheduledDate || Number.isNaN(scheduledDate.getTime()))
    ) {
      return NextResponse.json(
        { error: "A valid scheduled date is required" },
        { status: 400 }
      );
    }

    const [post] = await db.insert(posts).values({
      id:           randomUUID(),
      creatorId,
      title:        title ?? null,
      description:  description ?? null,
      mediaType:    cover.mediaType,
      mediaUrl:     cover.mediaUrl,
      thumbnailUrl: cover.thumbnailUrl ?? null,
      duration:     cover.duration != null ? Math.round(cover.duration) : null,
      mediaCount:   items.length,
      isLocked:     isLocked ?? false,
      ppvPrice:     ppvPrice != null ? Number(ppvPrice).toFixed(2) : null,
      status:       postStatus,
      scheduledFor: scheduledDate,
      publishedAt:  postStatus === "published" ? new Date() : null,
      likeCount:    0,
      commentCount: 0,
    }).returning();

    await db.insert(postMedia).values(items.map((item: any, sortOrder: number) => ({
      postId: post.id,
      sortOrder,
      mediaType: item.mediaType,
      mediaUrl: item.mediaUrl,
      thumbnailUrl: item.thumbnailUrl ?? null,
      duration: item.duration != null ? Math.round(item.duration) : null,
    })));

    if (postStatus === "scheduled") {
      await db.insert(scheduledPosts).values({
        creatorId,
        title: title ?? "Untitled post",
        description: description ?? null,
        mediaType: cover.mediaType,
        mediaUrl: cover.mediaUrl,
        thumbnailUrl: cover.thumbnailUrl ?? null,
        isLocked: isLocked ?? false,
        ppvPrice: post.ppvPrice,
        scheduledFor: scheduledDate!,
        status: "scheduled",
        publishedPostId: post.id,
      });
    }

    return NextResponse.json({ success: true, post }, { status: 201 });
  } catch (e: any) {
    console.error("[agency/posts/create]", e?.message);
    return NextResponse.json({ error: "Failed to create post", detail: e?.message }, { status: 500 });
  }
}