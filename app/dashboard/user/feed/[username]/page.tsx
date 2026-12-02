// app/[username]/page.tsx
import { notFound } from "next/navigation";
import { db } from "@/db";
import { creators, profiles, user, subscriptions, posts, postMedia } from "@/db/schema";
import { eq, and, desc, sql, inArray, asc } from "drizzle-orm";
import { getSession } from "@/lib/auth/guard";
import { CreatorProfileDashboard } from "@/components/profile/CreatorProfileDashboard";
import { getSuggestedCreators } from "@/lib/queries/suggested-creators";
import { SuggestedCreatorsSidebar } from "@/components/feed/SuggestedCreatorFeed";
import { recordQuestAction } from "@/lib/quest-progress.service";


export default async function CreatorProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  // ── Look up profile by username ────────────────────────────────────────────
  const [profileRow] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, username))
    .limit(1);

  if (!profileRow) notFound();

  // ── Look up user ───────────────────────────────────────────────────────────
  const [userRow] = await db
    .select()
    .from(user)
    .where(eq(user.id, profileRow.id))
    .limit(1);

  if (!userRow) notFound();

  // ── Look up creator record ─────────────────────────────────────────────────
  const [creatorRow] = await db
    .select()
    .from(creators)
    .where(eq(creators.userId, userRow.id))
    .limit(1);

  if (!creatorRow) notFound();

  // ── Session ────────────────────────────────────────────────────────────────
  const session      = await getSession();
  const currentUserId = session?.user?.id ?? null;
  const isOwnProfile = currentUserId === userRow.id;
  if (creatorRow.isArchived && !isOwnProfile) notFound();

  if (session?.user.role === "user" && !isOwnProfile) {
    await recordQuestAction(session.user.id, "view_profile");
  }

  // ── Subscription status ────────────────────────────────────────────────────
  let isSubscribed      = false;
  let subscriptionTier: "standard" | "vip" | null = null;

  if (currentUserId && !isOwnProfile) {
    const [sub] = await db
      .select({ tier: subscriptions.tier, status: subscriptions.status })
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.userId,    currentUserId),
          eq(subscriptions.creatorId, creatorRow.id),
          eq(subscriptions.status,    "active"),
        )
      )
      .limit(1);

    if (sub) {
      isSubscribed     = true;
      subscriptionTier = sub.tier;
    }
  }

  // ── Posts ──────────────────────────────────────────────────────────────────
  const postRows = await db
    .select()
    .from(posts)
    .where(
      and(
        eq(posts.creatorId, creatorRow.id),
        eq(posts.status,    "published"),
      )
    )
    .orderBy(desc(sql`coalesce(${posts.publishedAt}, ${posts.createdAt})`), desc(posts.createdAt))
    .limit(30);

  const postMediaRows = postRows.length > 0
    ? await db.select({
        postId: postMedia.postId,
        sortOrder: postMedia.sortOrder,
        mediaType: postMedia.mediaType,
        mediaUrl: postMedia.mediaUrl,
        thumbnailUrl: postMedia.thumbnailUrl,
        duration: postMedia.duration,
      }).from(postMedia)
        .where(inArray(postMedia.postId, postRows.map((post) => post.id)))
        .orderBy(asc(postMedia.sortOrder))
    : [];
  const mediaByPost = new Map<string, typeof postMediaRows>();
  for (const media of postMediaRows) {
    const items = mediaByPost.get(media.postId) ?? [];
    items.push(media);
    mediaByPost.set(media.postId, items);
  }

  // ── Suggested creators ─────────────────────────────────────────────────────
  const suggestedCreators = await getSuggestedCreators(
    currentUserId,
    userRow.id,  // exclude the creator being viewed
    8,
  );
  console.log("[creator-profile] suggestedCreators:", suggestedCreators.length);

  // ── Shape the profile prop ─────────────────────────────────────────────────
  const profile = {
    userId:          userRow.id,
    name:            userRow.name,
    username:        profileRow.username ?? username,
    bio:             profileRow.bio        ?? null,
    avatarUrl:       profileRow.avatarUrl  ?? null,
    coverUrl:        profileRow.coverUrl   ?? null,
    location:        profileRow.location   ?? null,
    website:         profileRow.website    ?? null,
    joinedAt:        userRow.createdAt,
    isVerified:      creatorRow.isVerified ?? false,
    subscriberCount: creatorRow.subscriberCount ?? 0,
    postCount:       creatorRow.postCount        ?? 0,
    standardPrice:   creatorRow.standardPrice != null
                       ? Number(creatorRow.standardPrice)
                       : null,
    vipPrice:        creatorRow.vipPrice != null
                       ? Math.round(Number(creatorRow.vipPrice) * 100)
                       : null,
    isCreator:       true,
    creatorId:       creatorRow.id,
  };

  // ── Shape posts ────────────────────────────────────────────────────────────
  const shapedPosts = postRows.map((p) => ({
    id:           p.id,
    title:        p.title        ?? null,
    description:  p.description  ?? null,
    mediaType:    (p.mediaType   ?? "image") as "image" | "video",
    mediaUrl:     p.mediaUrl     ?? "",
    thumbnailUrl: p.thumbnailUrl ?? null,
    duration:     p.duration     ?? null,
    mediaItems:   !p.isLocked || isSubscribed || isOwnProfile ? (mediaByPost.get(p.id) ?? []) : [],
    isLocked:     p.isLocked     ?? false,
    ppvPrice:     p.ppvPrice != null ? Number(p.ppvPrice) : null,
    likeCount:    p.likeCount    ?? 0,
    commentCount: p.commentCount ?? 0,
    createdAt:    p.createdAt,
    isLiked:      false,
  }));

 // app/[username]/page.tsx
// Replace the return statement with this:

// app/[username]/page.tsx — update the return statement:


return (
  <div className="w-full" style={{ fontFamily: "'Be Vietnam Pro', sans-serif" }}>
    <div className="flex gap-6 max-w-6xl mx-auto" style={{ alignItems: "flex-start" }}>

      {/* ── Main: creator profile ── */}
      <main className="flex-1 min-w-0">
        <CreatorProfileDashboard
          profile={profile}
          posts={shapedPosts}
          isOwnProfile={isOwnProfile}
          isSubscribed={isSubscribed}
          subscriptionTier={subscriptionTier}
          currentUserId={currentUserId}
        />
      </main>

      {/* ── Right: fixed sidebar — identical to feed page ── */}
      {suggestedCreators.length > 0 && (
      <aside className="hidden lg:block w-72 shrink-0">
  <div
    style={{
      position:       "fixed",
      top:            "5rem",
      right:          "calc((100vw - 72rem - var(--sidebar-width, 256px)) / 2)",
      width:          "18rem",
      maxHeight:      "calc(100vh - 5.5rem)",
      overflowY:      "auto",
      scrollbarWidth: "none",
      transition:     "right 0.3s ease",  // matches sidebar animation
    }}
  >
    <SuggestedCreatorsSidebar
      initialCreators={suggestedCreators}
      currentUserId={currentUserId}
    />
  </div>
</aside>
      )}

    </div>
  </div>
);
}