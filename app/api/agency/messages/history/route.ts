// app/api/agency/messages/history/route.ts
import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { or, and, eq, desc, lt } from "drizzle-orm";
import { getManagedCreatorByUserId } from "@/lib/auth/agency";

const DEFAULT_LIMIT = 40;
const MAX_LIMIT     = 100;

export async function GET(req: NextRequest) {
  const { session, error } = await assertRole(req, "agency");
  if (error) return error;

  try {
    const { searchParams }   = new URL(req.url);
    const creatorUserId      = searchParams.get("creatorUserId");
    const subscriberUserId   = searchParams.get("subscriberUserId");
    const before             = searchParams.get("before"); // ISO createdAt cursor for older pages
    const limitParam         = Number(searchParams.get("limit") ?? DEFAULT_LIMIT);
    const limit              = Math.min(
      Math.max(Number.isFinite(limitParam) && limitParam > 0 ? limitParam : DEFAULT_LIMIT, 1),
      MAX_LIMIT
    );

    if (!creatorUserId || !subscriberUserId) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }
    const managed = await getManagedCreatorByUserId(session.user.id, creatorUserId);
    if (!managed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Optional cursor — ignore if malformed
    const beforeDate = before ? new Date(before) : null;
    const useCursor  = !!beforeDate && !isNaN(beforeDate.getTime());

    const conversationFilter = or(
      and(
        eq(messages.fromUserId, creatorUserId),
        eq(messages.toUserId, subscriberUserId)
      ),
      and(
        eq(messages.fromUserId, subscriberUserId),
        eq(messages.toUserId, creatorUserId)
      )
    );

    // Fetch newest-first, one extra row to detect whether older pages exist
    const rows = await db
      .select()
      .from(messages)
      .where(
        useCursor
          ? and(conversationFilter, lt(messages.createdAt, beforeDate!))
          : conversationFilter
      )
      .orderBy(desc(messages.createdAt))
      .limit(limit + 1);

    const hasMore        = rows.length > limit;
    const page           = hasMore ? rows.slice(0, limit) : rows;
    const messageHistory = page.reverse(); // ascending order for the UI

    // ── KEPT FROM YOUR ORIGINAL ROUTE ──────────────────────────────────────
    // Marks subscriber → creator messages as read.
    // This is what clears the "unread_messages" count in getAgencyDashboardData,
    // so it must run on every history fetch (including polls and older pages).
    await db
      .update(messages)
      .set({ isRead: true })
      .where(
        and(
          eq(messages.fromUserId, subscriberUserId),
          eq(messages.toUserId, creatorUserId),
          eq(messages.isRead, false)
        )
      );

    return NextResponse.json({
      messages: messageHistory,
      hasMore,
    });
  } catch (err) {
    console.error("[Get Message History] Error:", err);
    return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 });
  }
}