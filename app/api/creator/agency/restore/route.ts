import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNotNull } from "drizzle-orm";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { agencyCreators, creators } from "@/db/schema";

export async function POST(req: NextRequest) {
  const { session, error } = await assertRole(req, "creator");
  if (error) return error;

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body.agencyId !== "string" || body.agencyId.length === 0) {
      return NextResponse.json({ error: "Agency ID is required" }, { status: 400 });
    }

    const [creator] = await db
      .select({ id: creators.id })
      .from(creators)
      .where(eq(creators.userId, session.user.id))
      .limit(1);

    if (!creator) return NextResponse.json({ error: "Creator account not found" }, { status: 404 });
    const restored = await db
      .update(agencyCreators)
      .set({ archivedAt: null })
      .where(and(
        eq(agencyCreators.creatorId, creator.id),
        eq(agencyCreators.agencyId, body.agencyId),
        isNotNull(agencyCreators.archivedAt),
      ))
      .returning({ id: agencyCreators.id });

    if (restored.length === 0) {
      return NextResponse.json({ error: "No archived agency relationship found" }, { status: 404 });
    }

    await db
      .update(creators)
      .set({ isArchived: false, updatedAt: new Date() })
      .where(eq(creators.id, creator.id));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Creator Restore Agency] Error:", error);
    return NextResponse.json({ error: "Failed to restore agency relationship" }, { status: 500 });
  }
}
