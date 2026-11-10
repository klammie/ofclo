// app/api/agency/messages/conversations/route.ts
import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { conversations, user, profiles } from "@/db/schema";
import { eq, inArray, or } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const { error } = await assertRole(req, "agency");
  if (error) return error;

  try {
    const { searchParams } = new URL(req.url);
    const creatorUserId = searchParams.get("creatorUserId");

    if (!creatorUserId) {
      return NextResponse.json({ error: "Creator user ID required" }, { status: 400 });
    }

    // Get all conversations for this creator
    const rows = await db.select().from(conversations).where(or(
      eq(conversations.participant1Id, creatorUserId),
      eq(conversations.participant2Id, creatorUserId),
    ));
    const otherUserIds = rows.map((row) =>
      row.participant1Id === creatorUserId ? row.participant2Id : row.participant1Id
    );
    const userDetails = otherUserIds.length > 0
      ? await db.select({
          id: user.id,
          name: user.name,
          avatarUrl: profiles.avatarUrl,
        }).from(user)
          .leftJoin(profiles, eq(user.id, profiles.id))
          .where(inArray(user.id, otherUserIds))
      : [];
    const userById = new Map(userDetails.map((row) => [row.id, row]));
    const result = rows.map((row) => {
      const otherUserId = row.participant1Id === creatorUserId
        ? row.participant2Id
        : row.participant1Id;
      const otherUser = userById.get(otherUserId);

      return {
        user_id: otherUserId,
        user_name: otherUser?.name ?? "",
        user_avatar: otherUser?.avatarUrl ?? null,
        last_message: row.lastMessageContent,
        last_message_time: row.lastMessageAt,
        last_message_sender_id: row.lastMessageSenderId,
        unread_count: row.participant1Id === creatorUserId
          ? row.unreadCountUser1
          : row.unreadCountUser2,
      };
    }).sort((first, second) =>
      (second.last_message_time?.getTime() ?? 0) - (first.last_message_time?.getTime() ?? 0)
    );

    return NextResponse.json({ conversations: result });
  } catch (err) {
    console.error("[Get Conversations] Error:", err);
    return NextResponse.json({ error: "Failed to fetch conversations" }, { status: 500 });
  }
}