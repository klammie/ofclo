// app/api/messages/send/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { messages, conversations, profiles, creators, agencies, notifications } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import {
  awardCreatorMessageFanPassXp,
  getCreatorDmAccess,
  getCreatorMessageXpReward,
} from "@/lib/messages/dm-access";
import { grantStatusXp } from "@/lib/status-xp.service";
import { replyToIncomingMessage } from "@/lib/ai/auto-reply";
import { recordQuestAction } from "@/lib/quest-progress.service";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { toUserId, content, mediaUrl, mediaType, isPpv = false, ppvPrice } = body;

  if (!toUserId)
    return NextResponse.json({ error: "toUserId is required" }, { status: 400 });
  if (!content?.trim() && !mediaUrl)
    return NextResponse.json({ error: "content or mediaUrl is required" }, { status: 400 });
  if (content?.length > 2000)
    return NextResponse.json({ error: "Message too long" }, { status: 400 });
  if (toUserId === session.user.id)
    return NextResponse.json({ error: "Cannot message yourself" }, { status: 400 });

  try {
    const dmAccess = session.user.role === "user"
      ? await getCreatorDmAccess(session.user.id, toUserId)
      : null;
    const xpReward = session.user.role === "user"
      ? await getCreatorMessageXpReward(session.user.id, toUserId)
      : null;

    if (dmAccess?.remaining === 0) {
      return NextResponse.json({
        error: dmAccess.limit === 0
          ? "Only subscribers and VIP Pass members can message legendary creators."
          : `You've reached your ${dmAccess.limit}-message daily limit for ${dmAccess.rarity} creators. Subscribe to this creator or purchase a VIP Pass to keep messaging.`,
        code: "DM_DAILY_LIMIT_REACHED",
        dmAccess,
      }, { status: 429 });
    }

    // ── Insert the message ────────────────────────────────────────────────────
    const [message] = await db
      .insert(messages)
      .values({
        fromUserId: session.user.id,
        toUserId,
        content:    content?.trim() ?? null,
        mediaUrl:   mediaUrl  ?? null,
        mediaType:  mediaType ?? null,
        isPpv,
        ppvPrice:   ppvPrice != null ? String(Number(ppvPrice).toFixed(2)) : null,
        isRead:     false,
        createdAt:  new Date(),
      })
      .returning();

    if (session.user.role === "user") {
      await recordQuestAction(session.user.id, "send_message");
    }

    let xpAwarded = 0;
    if (xpReward) {
      const statusXpAmount = xpReward.amount * (xpReward.reason === "fan_pass_vip" ? 2 : 1);
      const granted = await grantStatusXp(
        session.user.id,
        statusXpAmount,
        "message_sent",
        message.id,
        xpReward.reason === "fan_pass_vip"
          ? "Messaged a creator as a Fan Pass VIP"
          : "Messaged a subscribed creator",
      );
      if (granted) xpAwarded = statusXpAmount;

      if (xpReward.seasonId !== null) {
        try {
          await awardCreatorMessageFanPassXp(
            session.user.id,
            xpReward.seasonId,
            xpReward.amount,
          );
        } catch (error) {
          console.error("[messages/send] Fan Pass message XP award failed:", error);
        }
      }
    }

    // ── Upsert conversation row ───────────────────────────────────────────────
    // Sort participant IDs so (A,B) and (B,A) always produce the same row
   

    const [p1, p2] = [session.user.id, toUserId].sort();
    const isP1Sender = session.user.id === p1;

    const messageAt = new Date();
    await db.insert(conversations).values({
      participant1Id: p1,
      participant2Id: p2,
      lastMessageId: message.id,
      lastMessageContent: content?.trim() ?? null,
      lastMessageAt: messageAt,
      lastMessageSenderId: session.user.id,
      unreadCountUser1: isP1Sender ? 0 : 1,
      unreadCountUser2: isP1Sender ? 1 : 0,
      createdAt: messageAt,
      updatedAt: messageAt,
    }).onConflictDoUpdate({
      target: [conversations.participant1Id, conversations.participant2Id],
      set: {
        lastMessageId: message.id,
        lastMessageContent: content?.trim() ?? null,
        lastMessageAt: messageAt,
        lastMessageSenderId: session.user.id,
        unreadCountUser1: isP1Sender
          ? conversations.unreadCountUser1
          : sql`${conversations.unreadCountUser1} + 1`,
        unreadCountUser2: isP1Sender
          ? sql`${conversations.unreadCountUser2} + 1`
          : conversations.unreadCountUser2,
        updatedAt: messageAt,
      },
    });

    // ── Fetch sender profile for notification ─────────────────────────────────
    const senderProfile = await db.query.profiles?.findFirst?.({
      where: eq(profiles.id, session.user.id),
    });

    const senderName = session.user.name ?? senderProfile?.username ?? "Someone";
    const snippet    = (content?.trim() ?? "📎 Media")
      .slice(0, 60) + ((content?.trim()?.length ?? 0) > 60 ? "…" : "");

    // ── Notify recipient ──────────────────────────────────────────────────────
    try {
      const notifBase = {
        type:      "new_message" as const,
        priority:  "high"        as const,
        title:     `New message from ${senderName}`,
        body:      snippet,
        icon:      "💬",
        actionUrl: `/dashboard/user/message/${session.user.id}`,
        actorId:   session.user.id,
        actorName: senderName,
        entityId:  session.user.id,
        isRead:    false,
        createdAt: new Date(),
      };

      // Notify the recipient
      await db.insert(notifications).values({
        id:     randomUUID(),
        userId: toUserId,
        ...notifBase,
      });

      // If the recipient is a creator, also notify their agency
      const creator = await db.query.creators.findFirst({
        where: eq(creators.userId, toUserId),
        columns: { agencyId: true },
      }).catch(() => null);

      if (creator?.agencyId) {
        const agency = await db.query.agencies.findFirst({
          where: eq(agencies.id, creator.agencyId),
          columns: { userId: true },
        }).catch(() => null);

        if (agency && agency.userId !== session.user.id) {
          await db.insert(notifications).values({
            id:        randomUUID(),
            userId:    agency.userId,
            ...notifBase,
            title:     `${senderName} messaged one of your creators`,
            actionUrl: `/dashboard/agency/creators`,
          });
        }
      }
    } catch (e) {
      console.error("[messages/send] notification error:", e);
    }

    try {
      await replyToIncomingMessage(message.id);
    } catch (error) {
      console.error("[messages/send] AI auto-reply failed:", error);
    }

    return NextResponse.json({
      xpAwarded,
      dmAccess: dmAccess
        ? {
            ...dmAccess,
            sentToday: dmAccess.sentToday + 1,
            remaining: Math.max(0, dmAccess.remaining - 1),
          }
        : null,
      message: {
        id:         message.id,
        fromUserId: message.fromUserId,
        toUserId:   message.toUserId,
        content:    message.content,
        mediaType:  message.mediaType,
        mediaUrl:   message.mediaUrl,
        isPpv:      message.isPpv,
        ppvPrice:   message.ppvPrice,
        isRead:     message.isRead,
        createdAt:  message.createdAt
          ? new Date(message.createdAt).toISOString()
          : new Date().toISOString(),
        isUnlocked: false,
      },
    }, { status: 201 });

  } catch (e: any) {
    console.error("[POST /api/messages/send]", e?.message ?? e);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}