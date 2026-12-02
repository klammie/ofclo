import { db } from "@/db";
import { posts, postMedia, subscriptions, creators, user, profiles, likes, bookmarks, ppvUnlocks } from "@/db/schema";
import { asc, inArray, sql } from "drizzle-orm";

export async function getFeedPosts(userId: string, page: number = 1, limit: number = 20) {
  const offset = (page - 1) * limit;

  const results = await db.all<{
    post_id: string;
    creator_id: string;
    creator_name: string;
    creator_username: string;
    creator_avatar: string | null;
    title: string | null;
    description: string | null;
    media_type: string; // ✅ FIXED: Changed from content_type
    media_url: string;
    thumbnail_url: string | null;
    is_locked: number;
    ppv_price: string | null;
    like_count: number;
    comment_count: number;
    created_at: number;
    is_liked: number;
    is_bookmarked: number;
  }>(sql`
    SELECT 
      p.id as post_id,
      c.id as creator_id,
      u.name as creator_name,
      COALESCE(pr.username, substr(u.email, 1, instr(u.email, '@') - 1)) as creator_username,
      pr.avatar_url as creator_avatar,
      p.title,
      p.description,
      p.media_type,
      p.media_url,
      p.thumbnail_url,
      CASE
        WHEN p.is_locked = 1
          AND p.ppv_price IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM ${ppvUnlocks} pu
            WHERE pu.post_id = p.id
              AND pu.user_id = ${userId}
              AND pu.payment_status = 'completed'
          )
        THEN 1
        ELSE 0
      END as is_locked,
      p.ppv_price,
      p.like_count,
      p.comment_count,
      p.created_at,
      EXISTS(
        SELECT 1 FROM ${likes} l 
        WHERE l.post_id = p.id AND l.user_id = ${userId}
      ) as is_liked,
      EXISTS(
        SELECT 1 FROM ${bookmarks} b
        WHERE b.post_id = p.id AND b.user_id = ${userId}
      ) as is_bookmarked
    FROM ${posts} p
    JOIN ${creators} c ON p.creator_id = c.id
    JOIN ${subscriptions} s ON c.id = s.creator_id
    JOIN ${user} u ON c.user_id = u.id
    LEFT JOIN ${profiles} pr ON u.id = pr.id
    WHERE s.user_id = ${userId}
      AND s.status = 'active'
      AND p.status = 'published'
      AND c.is_archived = 0
    ORDER BY COALESCE(p.published_at, p.created_at) DESC, p.created_at DESC
    LIMIT ${limit}
    OFFSET ${offset}
  `);

  const postIds = results.map((row) => row.post_id);
  const mediaRows = postIds.length > 0
    ? await db.select({
        postId: postMedia.postId,
        sortOrder: postMedia.sortOrder,
        mediaType: postMedia.mediaType,
        mediaUrl: postMedia.mediaUrl,
        thumbnailUrl: postMedia.thumbnailUrl,
        duration: postMedia.duration,
      }).from(postMedia)
        .where(inArray(postMedia.postId, postIds))
        .orderBy(asc(postMedia.sortOrder))
    : [];
  const mediaByPost = new Map<string, typeof mediaRows>();
  for (const media of mediaRows) {
    const items = mediaByPost.get(media.postId) ?? [];
    items.push(media);
    mediaByPost.set(media.postId, items);
  }

  return results.map(row => ({
    id: row.post_id,
    creator: {
      id: row.creator_id,
      name: row.creator_name,
      username: row.creator_username,
      avatarUrl: row.creator_avatar,
    },
    title: row.title,
    description: row.description,
    mediaType: row.media_type, // ✅ FIXED
    mediaUrl: row.media_url,
    thumbnailUrl: row.thumbnail_url,
    mediaItems: mediaByPost.get(row.post_id) ?? [],
    isLocked: Boolean(row.is_locked),
    ppvPrice: row.ppv_price ? parseFloat(row.ppv_price) : null,
    likeCount: row.like_count,
    commentCount: row.comment_count,
    createdAt: new Date(row.created_at),
    isLiked: Boolean(row.is_liked),
    isBookmarked: Boolean(row.is_bookmarked),
  }));
}