// app/api/agency/applications/review/route.ts
import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { db } from "@/db";
import { agencies, agencyCreators, creatorApplication, creators, user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getDefaultAgencyId, linkCreatorToAgency } from "@/lib/agency-assignment";

export async function POST(req: NextRequest) {
  const { session, error } = await assertRole(req, "agency");
  if (error) return error;

  try {
    const { applicationId, action, reason } = await req.json();

    // Get application
    const [application] = await db
      .select()
      .from(creatorApplication)
      .where(eq(creatorApplication.id, applicationId))
      .limit(1);

    if (!application) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }
    const defaultAgencyId = await getDefaultAgencyId();
    const [reviewingAgency] = await db
      .select({ id: agencies.id })
      .from(agencies)
      .where(eq(agencies.userId, session.user.id))
      .limit(1);
    if (!reviewingAgency || reviewingAgency.id !== defaultAgencyId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!["submitted", "under_review", "more_info_required"].includes(application.status)) {
      return NextResponse.json({ error: "Application already reviewed" }, { status: 400 });
    }

    if (action === "approve") {
      const agencyId = defaultAgencyId;

      // Create creator account
      const [newCreator] = await db
        .insert(creators)
        .values({
          userId: application.userId,
          agencyId,
          isVerified: false,
          subscriberCount: 0,
          postCount: 0,
          standardPrice: application.subscriptionPrice,
          vipPrice: "19.99",
        })
        .returning();

      // Update user role
      await db
        .update(user)
        .set({ role: "creator" })
        .where(eq(user.id, application.userId));

      await linkCreatorToAgency(newCreator.id, agencyId);
      if (reviewingAgency && reviewingAgency.id !== agencyId) {
        await db.insert(agencyCreators).values({
          agencyId: reviewingAgency.id,
          creatorId: newCreator.id,
        }).onConflictDoNothing();
      }

      // Update application
      await db
        .update(creatorApplication)
        .set({
          status: "approved",
          reviewedBy: session.user.id,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(creatorApplication.id, applicationId));

      console.log(`[Agency] Approved creator application: ${application.userId}`);

      return NextResponse.json({ success: true, action: "approved" });
    } else if (action === "reject") {
      // Update application
      await db
        .update(creatorApplication)
        .set({
          status: "rejected",
          reviewedBy: session.user.id,
          reviewedAt: new Date(),
          rejectionReason: reason,
          updatedAt: new Date(),
        })
        .where(eq(creatorApplication.id, applicationId));

      console.log(`[Agency] Rejected creator application: ${application.userId}`);

      return NextResponse.json({ success: true, action: "rejected" });
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (err) {
    console.error("[Agency Review] Error:", err);
    return NextResponse.json({ error: "Failed to review application" }, { status: 500 });
  }
}