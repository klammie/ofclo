// lib/queries/messages.ts
// Message queries - SERVER ONLY

import { db } from "@/db";
import { messages, conversations, user, profiles } from "@/db/schema";
import { eq, and, or, asc, inArray } from "drizzle-orm";
import { ppvPurchases } from "@/db/schema";

export interface ConversationWithUser {
  id: string;
  conversationId: string;
  participant1Id: string;
  participant2Id: string;
  otherUser: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string | null;
  };
  lastMessageContent: string | null;
  lastMessageAt: Date | null;
  lastMessageSenderId: string | null;
  unreadCount: number;
  unreadCountUser1: number;
  unreadCountUser2: number;
  updatedAt: Date;
}


export type MessageWithSender = {
  id: string;
  fromUserId: string;
  toUserId: string;
  content: string;
  isRead: boolean;
  createdAt: Date;
  sender: {
    name: string;
    username: string;
    avatarUrl: string | null;
  };
};

/**
 * Get all conversations for a user
 */

export async function getUserConversations(
  userId: string
): Promise<ConversationWithUser[]> {
  
  const rows = await db.select().from(conversations)
    .where(or(
      eq(conversations.participant1Id, userId),
      eq(conversations.participant2Id, userId),
    ));
  const otherUserIds = rows.map((row) =>
    row.participant1Id === userId ? row.participant2Id : row.participant1Id
  );

  if (otherUserIds.length === 0) return [];

  const users = await db.select({
    id: user.id,
    name: user.name,
    username: profiles.username,
    avatarUrl: profiles.avatarUrl,
  }).from(user)
    .leftJoin(profiles, eq(user.id, profiles.id))
    .where(inArray(user.id, otherUserIds));
  const userById = new Map(users.map((row) => [row.id, row]));

  return rows.map((row) => {
    const otherUserId = row.participant1Id === userId
      ? row.participant2Id
      : row.participant1Id;
    const otherUser = userById.get(otherUserId);

    return {
      id: row.id,
      conversationId: row.id,
      participant1Id: row.participant1Id,
      participant2Id: row.participant2Id,
      otherUser: {
        id:        otherUserId,
        name:      otherUser?.name ?? "",
        username:  otherUser?.username ?? otherUser?.name.toLowerCase().replace(/\s+/g, "") ?? "",
        avatarUrl: otherUser?.avatarUrl ?? null,
      },
      lastMessageContent:  row.lastMessageContent,
      lastMessageAt:       row.lastMessageAt,
      lastMessageSenderId: row.lastMessageSenderId,
      unreadCount: row.participant1Id === userId ? row.unreadCountUser1 : row.unreadCountUser2,
      unreadCountUser1: row.unreadCountUser1,
      unreadCountUser2: row.unreadCountUser2,
      updatedAt: row.updatedAt,
  };
  }).sort((first, second) =>
    (second.lastMessageAt ?? second.updatedAt).getTime() -
    (first.lastMessageAt ?? first.updatedAt).getTime()
  );
}


/**
 * Get message history between two users
 */
// lib/queries/messages.ts (or wherever you have this)
export async function getMessageHistory(userId1: string, userId2: string, limit: number = 50) {
  const messageHistory = await db.select().from(messages)
    .where(or(
      and(eq(messages.fromUserId, userId1), eq(messages.toUserId, userId2)),
      and(eq(messages.fromUserId, userId2), eq(messages.toUserId, userId1)),
    ))
    .orderBy(asc(messages.createdAt))
    .limit(limit);
  const purchases = messageHistory.length > 0
    ? await db.select({
        messageId: ppvPurchases.messageId,
        giftName: ppvPurchases.giftName,
        giftIcon: ppvPurchases.giftIcon,
        giftRarity: ppvPurchases.giftRarity,
      }).from(ppvPurchases)
        .where(inArray(ppvPurchases.messageId, messageHistory.map((message) => message.id)))
    : [];
  const purchaseByMessageId = new Map(purchases.map((purchase) => [purchase.messageId, purchase]));

  return messageHistory.map(row => ({
    id: row.id,
    fromUserId: row.fromUserId,
    toUserId: row.toUserId,
    content: row.content,
    mediaType: row.mediaType,
    mediaUrl: row.isPpv && row.fromUserId !== userId1 && !purchaseByMessageId.has(row.id)
      ? null
      : row.mediaUrl,
    thumbnailUrl: row.isPpv && row.fromUserId !== userId1 && !purchaseByMessageId.has(row.id) &&
      row.thumbnailUrl === row.mediaUrl
      ? null
      : row.thumbnailUrl,
    isPpv: row.isPpv,
    ppvPrice: row.ppvPrice,
    isRead: row.isRead,
    createdAt: row.createdAt,
    isUnlocked: purchaseByMessageId.has(row.id),
    ppvGift: purchaseByMessageId.get(row.id)?.giftName
      ? {
          name: purchaseByMessageId.get(row.id)!.giftName!,
          icon: purchaseByMessageId.get(row.id)!.giftIcon ?? "",
          rarity: purchaseByMessageId.get(row.id)!.giftRarity ?? "common",
        }
      : null,
    isOwn: row.fromUserId === userId1,
  }));
}

// lib/queries/messages.ts


export async function getMessageHistoryWithUnlocks(
  currentUserId: string,
  otherUserId: string,
  limit: number = 50
) {
  const messageHistory = await db.select().from(messages)
    .where(or(
      and(eq(messages.fromUserId, currentUserId), eq(messages.toUserId, otherUserId)),
      and(eq(messages.fromUserId, otherUserId), eq(messages.toUserId, currentUserId)),
    ))
    .orderBy(asc(messages.createdAt))
    .limit(limit);
  const purchases = messageHistory.length > 0
    ? await db.select({
        messageId: ppvPurchases.messageId,
        giftName: ppvPurchases.giftName,
        giftIcon: ppvPurchases.giftIcon,
        giftRarity: ppvPurchases.giftRarity,
      }).from(ppvPurchases)
        .where(and(
          eq(ppvPurchases.userId, currentUserId),
          inArray(ppvPurchases.messageId, messageHistory.map((message) => message.id)),
        ))
    : [];
  const purchaseByMessageId = new Map(purchases.map((purchase) => [purchase.messageId, purchase]));

  return messageHistory.map(row => ({
    id: row.id,
    fromUserId: row.fromUserId,
    toUserId: row.toUserId,
    content: row.content,
    mediaType: row.mediaType,
    mediaUrl: row.isPpv && row.fromUserId !== currentUserId && !purchaseByMessageId.has(row.id)
      ? null
      : row.mediaUrl,
    thumbnailUrl: row.isPpv && row.fromUserId !== currentUserId && !purchaseByMessageId.has(row.id) &&
      row.thumbnailUrl === row.mediaUrl
      ? null
      : row.thumbnailUrl,
    isPpv: row.isPpv,
    ppvPrice: row.ppvPrice,
    isRead: row.isRead,
    createdAt: row.createdAt,
    isUnlocked: purchaseByMessageId.has(row.id),
    isOwn: row.fromUserId === currentUserId,
    ppvGift: purchaseByMessageId.get(row.id)?.giftName
      ? {
          name: purchaseByMessageId.get(row.id)!.giftName!,
          icon: purchaseByMessageId.get(row.id)!.giftIcon ?? "",
          rarity: purchaseByMessageId.get(row.id)!.giftRarity ?? "common",
        }
      : null,
  }));
}

/**
 * Get total unread message count for a user
 */
export async function getTotalUnreadCount(userId: string): Promise<number> {
  const rows = await db.select({
    participant1Id: conversations.participant1Id,
    unreadCountUser1: conversations.unreadCountUser1,
    unreadCountUser2: conversations.unreadCountUser2,
  }).from(conversations)
    .where(or(
      eq(conversations.participant1Id, userId),
      eq(conversations.participant2Id, userId),
    ));

  return rows.reduce((total, row) => total + (
    row.participant1Id === userId ? row.unreadCountUser1 : row.unreadCountUser2
  ), 0);
}

/**
 * Check if user can message another user
 * (e.g., must be subscribed to creator)
 */
export async function canUserMessage(
  fromUserId: string,
  toUserId: string
): Promise<boolean> {
  // For now, allow anyone to message anyone
  // You can add subscription checks here later
  return true;

  /* Example with subscription check:
  const [subscription] = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, fromUserId),
        eq(subscriptions.creatorId, toUserId), // If toUser is creator
        eq(subscriptions.status, 'active')
      )
    )
    .limit(1);

  return !!subscription;
  */
}