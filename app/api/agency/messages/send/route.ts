// app/api/agency/messages/send/route.ts (Replace existing)
import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { conversations, messages, agencies, agencyCreators } from "@/db/schema";
import { sql, eq, and } from "drizzle-orm";
import { getManagedCreatorByUserId } from "@/lib/auth/agency";

export async function POST(req: NextRequest) {
  const { session, error } = await assertRole(req, "agency");
  if (error) return error;

  try {
    const {
      creatorUserId,
      toUserId,
      content,
      isPpv,
      ppvPrice,
      mediaUrl,
      mediaType,
      thumbnailUrl,
    } = await req.json();

    if (!creatorUserId || !toUserId || (!content && !mediaUrl)) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const managed = await getManagedCreatorByUserId(session.user.id, creatorUserId);
    if (!managed) {
      return NextResponse.json(
        { error: "This creator is not managed by your agency" },
        { status: 403 }
      );
    }

    const priceCents = Math.round(Number(ppvPrice) * 100);
    if (
      isPpv &&
      (
        (mediaType !== "image" && mediaType !== "video") ||
        typeof mediaUrl !== "string" ||
        !mediaUrl ||
        !Number.isSafeInteger(priceCents) ||
        priceCents <= 0
      )
    ) {
      return NextResponse.json(
        { error: "A media file and valid PPV price are required" },
        { status: 400 },
      );
    }

    const [message] = await db
      .insert(messages)
      .values({
        fromUserId: creatorUserId,
        toUserId,
        content: content?.trim() || null,
        isPpv: Boolean(isPpv),
        ppvPrice: isPpv ? (priceCents / 100).toFixed(2) : null,
        mediaUrl: mediaUrl || null,
        mediaType: mediaType || null,
        thumbnailUrl: thumbnailUrl || mediaUrl || null,
        isRead: false,
      })
      .returning();

    const [p1, p2]   = [creatorUserId, toUserId].sort();
    const isP1Sender = creatorUserId === p1;

    const messageAt = new Date();
    const lastMessageContent = content?.trim() || "[Media]";
    await db.insert(conversations).values({
      participant1Id: p1,
      participant2Id: p2,
      lastMessageId: message.id,
      lastMessageContent,
      lastMessageAt: messageAt,
      lastMessageSenderId: creatorUserId,
      unreadCountUser1: isP1Sender ? 0 : 1,
      unreadCountUser2: isP1Sender ? 1 : 0,
      createdAt: messageAt,
      updatedAt: messageAt,
    }).onConflictDoUpdate({
      target: [conversations.participant1Id, conversations.participant2Id],
      set: {
        lastMessageId: message.id,
        lastMessageContent,
        lastMessageAt: messageAt,
        lastMessageSenderId: creatorUserId,
        unreadCountUser1: isP1Sender
          ? conversations.unreadCountUser1
          : sql`${conversations.unreadCountUser1} + 1`,
        unreadCountUser2: isP1Sender
          ? sql`${conversations.unreadCountUser2} + 1`
          : conversations.unreadCountUser2,
        updatedAt: messageAt,
      },
    });

    return NextResponse.json({ success: true, message });
  } catch (err) {
    console.error("[Send Message] Error:", err);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}