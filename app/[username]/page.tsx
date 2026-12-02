// app/[username]/page.tsx
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { user, profiles, creators, posts, postMedia } from "@/db/schema";
import { and, desc, eq, sql, inArray, asc, isNull, or } from "drizzle-orm";
import { CreatorProfilePublic } from "@/components/profile/CreatorProfilePublic";

interface ProfilePageProps {
  params: Promise<{
    username: string;
  }>;
}

export default async function UserProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;
  
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  // ✅ REDIRECT LOGGED-IN USERS TO DASHBOARD VERSION
  if (session?.user) {
    redirect(`/dashboard/user/feed/${username}`);
  }

  // Get profile for public view
  const [profile] = await db
    .select({
      userId: user.id,
      name: user.name,
      googleImage: user.image,
      username: profiles.username,
      bio: profiles.bio,
      avatarUrl: profiles.avatarUrl,
      coverUrl: profiles.coverUrl,
      location: profiles.location,
      website: profiles.website,
      createdAt: user.createdAt,
      creatorId: creators.id,
      isVerified: creators.isVerified,
      subscriberCount: creators.subscriberCount,
      postCount: creators.postCount,
      standardPrice: creators.standardPrice,
      vipPrice: creators.vipPrice,
    })
    .from(profiles)
    .innerJoin(user, eq(profiles.id, user.id))
    .leftJoin(creators, eq(user.id, creators.userId))
    .where(and(
      eq(profiles.username, username),
      or(isNull(creators.id), eq(creators.isArchived, false)),
    ))
    .limit(1);

  if (!profile) {
    notFound();
  }

  const profileFormatted = {
    userId: profile.userId,
    name: profile.name,
    username: profile.username,
    bio: profile.bio,
    avatarUrl: profile.avatarUrl ?? profile.googleImage,
    coverUrl: profile.coverUrl,
    location: profile.location,
    website: profile.website,
    joinedAt: profile.createdAt,
    isVerified: profile.isVerified ?? false,
    subscriberCount: profile.subscriberCount ?? 0,
    postCount: profile.postCount ?? 0,
    isCreator: !!profile.creatorId,
    creatorId: profile.creatorId,
    // Standard price is stored as cents and VIP price as dollars; both equal the coin price at 100 coins per dollar.
    standardPrice: profile.standardPrice != null ? profile.standardPrice : null,
    vipPrice: profile.vipPrice != null ? Math.round(Number(profile.vipPrice) * 100) : null,
  };

  // Public profiles show published posts, including locked previews.
  const postsData = profile.creatorId
    ? await db.select().from(posts)
        .where(and(
          eq(posts.creatorId, profile.creatorId),
          eq(posts.status, "published"),
        ))
        .orderBy(desc(sql`coalesce(${posts.publishedAt}, ${posts.createdAt})`), desc(posts.createdAt))
        .limit(10)
    : [];

  const postMediaRows = postsData.length > 0
    ? await db.select({
        postId: postMedia.postId,
        sortOrder: postMedia.sortOrder,
        mediaType: postMedia.mediaType,
        mediaUrl: postMedia.mediaUrl,
        thumbnailUrl: postMedia.thumbnailUrl,
        duration: postMedia.duration,
      }).from(postMedia)
        .where(inArray(postMedia.postId, postsData.map((post) => post.id)))
        .orderBy(asc(postMedia.sortOrder))
    : [];
  const mediaByPost = new Map<string, typeof postMediaRows>();
  for (const media of postMediaRows) {
    const items = mediaByPost.get(media.postId) ?? [];
    items.push(media);
    mediaByPost.set(media.postId, items);
  }

  const formattedPosts = postsData.map((post) => ({
    id: post.id,
    creatorId: post.creatorId,
    title: post.title,
    description: post.description,
    mediaType: post.mediaType as "image" | "video",
    mediaUrl: post.mediaUrl,
    thumbnailUrl: post.thumbnailUrl,
    mediaItems: post.isLocked ? [] : (mediaByPost.get(post.id) ?? []),
    isLocked: post.isLocked,
    ppvPrice: post.ppvPrice ? Number(post.ppvPrice) : null,
    status: post.status,
    likeCount: post.likeCount,
    commentCount: post.commentCount,
    createdAt: post.createdAt,
    isLiked: false,
  }));

  return (
    <CreatorProfilePublic
      profile={profileFormatted}
      posts={formattedPosts}
      isOwnProfile={false}
      isSubscribed={false}
      subscriptionTier={null}
      currentUserId={null}
    />
  );
}

export async function generateMetadata({ params }: ProfilePageProps) {
  const { username } = await params;
  
  const [profile] = await db
    .select({ name: user.name, bio: profiles.bio })
    .from(profiles)
    .innerJoin(user, eq(profiles.id, user.id))
    .leftJoin(creators, eq(user.id, creators.userId))
    .where(and(
      eq(profiles.username, username),
      or(isNull(creators.id), eq(creators.isArchived, false)),
    ))
    .limit(1);

  if (!profile) {
    return { title: "Profile Not Found" };
  }

  return {
    title: `${profile.name} (@${username}) - FanVault`,
    description: profile.bio || `Check out ${profile.name}'s profile on FanVault`,
  };
}