import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNotNull } from "drizzle-orm";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { agencies, agencyCreators, creators } from "@/db/schema";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ creatorId: string }> }
) {
  const { session, error } = await assertRole(req, "agency");
  if (error) return error;

  try {
    const { creatorId } = await params;
    const [agency] = await db
      .select({ id: agencies.id })
      .from(agencies)
      .where(eq(agencies.userId, session.user.id))
      .limit(1);

    if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

    const [restored] = await db
      .update(agencyCreators)
      .set({ archivedAt: null })
      .where(and(
        eq(agencyCreators.agencyId, agency.id),
        eq(agencyCreators.creatorId, creatorId),
        isNotNull(agencyCreators.archivedAt),
      ))
      .returning({ id: agencyCreators.id });

    if (!restored) {
      return NextResponse.json({ error: "Archived creator relationship not found" }, { status: 404 });
    }

    await db
      .update(creators)
      .set({ isArchived: false, updatedAt: new Date() })
      .where(eq(creators.id, creatorId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Restore Creator] Error:", error);
    return NextResponse.json({ error: "Failed to restore creator" }, { status: 500 });
  }
}
