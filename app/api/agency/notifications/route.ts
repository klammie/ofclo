// app/api/agency/notifications/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { agencies, agencyCreators, creators, notifications } from "@/db/schema";
import { eq, sql, and, inArray, isNull } from "drizzle-orm";
import { getAgencyNotifications } from "@/lib/queries/agency";

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [agency] = await db
    .select()
    .from(agencies)
    .where(eq(agencies.userId, session.user.id))
    .limit(1);

  if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor") ?? undefined;
  const limit  = parseInt(searchParams.get("limit") ?? "50");

  try {
    const data = await getAgencyNotifications(agency.id, limit, cursor);
    return NextResponse.json(data);
  } catch (error) {
    console.error("[GET /api/agency/notifications]", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// Lightweight endpoint for just unread count - optimized for polling
export async function HEAD() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return new Response(null, { status: 401 });

  const [agency] = await db
    .select()
    .from(agencies)
    .where(eq(agencies.userId, session.user.id))
    .limit(1);

  if (!agency) return new Response(null, { status: 404 });

  try {
    // Optimized single query for unread count
    const managedCreators = await db
      .select({ creatorUserId: creators.userId })
      .from(agencyCreators)
      .innerJoin(creators, eq(creators.id, agencyCreators.creatorId))
      .where(and(
        eq(agencyCreators.agencyId, agency.id),
        isNull(agencyCreators.archivedAt),
      ));

    if (managedCreators.length === 0) {
      return new Response(null, { status: 200, headers: { 'X-Unread-Count': '0' } });
    }

    const creatorUserIds = managedCreators.map((c) => c.creatorUserId);
    
    const [unreadResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(
        and(
          inArray(notifications.userId, creatorUserIds),
          eq(notifications.isRead, false)
        )
      );

    return new Response(null, { 
      status: 200, 
      headers: { 'X-Unread-Count': String(unreadResult?.count ?? 0) } 
    });
  } catch {
    console.error("[HEAD /api/agency/notifications] Failed to count unread notifications");
    return new Response(null, { status: 500 });
  }
}

// POST — mark a creator notification as read on behalf of agency
export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { notificationId } = await req.json().catch(() => ({}));
  if (!notificationId) return NextResponse.json({ error: "notificationId required" }, { status: 400 });

  try {
    await db.update(notifications)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(notifications.id, notificationId));
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to mark read" }, { status: 500 });
  }
}