// app/api/agency/creators/[creatorId]/remove/route.ts
import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { agencies, agencyCreators, creators } from "@/db/schema";
import { eq, and, isNull } from "drizzle-orm";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ creatorId: string }> }
) {
  const { session, error } = await assertRole(req, "agency");
  if (error) return error;

  try {
    const { creatorId } = await params;

    // Verify agency
    const [agency] = await db
      .select()
      .from(agencies)
      .where(eq(agencies.userId, session.user.id))
      .limit(1);

    if (!agency) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const [archived] = await db
      .update(agencyCreators)
      .set({ archivedAt: new Date() })
      .where(and(
        eq(agencyCreators.agencyId, agency.id),
        eq(agencyCreators.creatorId, creatorId),
        isNull(agencyCreators.archivedAt),
      ))
      .returning({ id: agencyCreators.id });

    if (!archived) {
      return NextResponse.json({ error: "Active creator relationship not found" }, { status: 404 });
    }

    await db
      .update(creators)
      .set({ isArchived: true, updatedAt: new Date() })
      .where(eq(creators.id, creatorId));

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[Remove Creator] Error:", err);
    return NextResponse.json({ error: "Failed to remove creator" }, { status: 500 });
  }
}