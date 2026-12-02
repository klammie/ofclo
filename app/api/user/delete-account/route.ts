// app/api/user/delete-account/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { eq, or } from "drizzle-orm";

export async function DELETE(req: NextRequest) {
  try {
    // Get the current session
    const session = await auth.api.getSession({ headers: await headers() });
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    // Delete all related data in the correct order (due to foreign key constraints)
    // Order matters: delete child tables before parent tables

    // 1. Delete two-factor authentication
    await db.delete(schema.twoFactor).where(eq(schema.twoFactor.userId, userId));

    // 2. Delete user's subscriptions
    await db.delete(schema.subscriptions).where(eq(schema.subscriptions.userId, userId));

    // 3. Delete subscription history
    await db.delete(schema.subscriptionHistory).where(eq(schema.subscriptionHistory.userId, userId));

    // 4. Delete user's likes
    await db.delete(schema.likes).where(eq(schema.likes.userId, userId));

    // 5. Delete user's comments
    await db.delete(schema.comments).where(eq(schema.comments.userId, userId));

    // 6. Delete user's bookmarks
    await db.delete(schema.bookmarks).where(eq(schema.bookmarks.userId, userId));

    // 7. Delete user's tips sent
    await db.delete(schema.tips).where(eq(schema.tips.fromUserId, userId));

    // 8. Delete user's PPV unlocks
    await db.delete(schema.ppvUnlocks).where(eq(schema.ppvUnlocks.userId, userId));

    // 9. Delete user's PPV purchases
    await db.delete(schema.ppvPurchases).where(eq(schema.ppvPurchases.userId, userId));

    // 10. Delete user's transactions
    await db.delete(schema.transactions).where(eq(schema.transactions.userId, userId));

    // 11. Delete wallet transactions
    await db.delete(schema.walletTransactions).where(eq(schema.walletTransactions.userId, userId));

    // 12. Delete crypto invoices
    await db.delete(schema.cryptoInvoices).where(eq(schema.cryptoInvoices.userId, userId));

    // 13. Delete user wallet
    await db.delete(schema.userWallet).where(eq(schema.userWallet.userId, userId));

    // 14. Delete user coin balance
    await db.delete(schema.userCoinBalance).where(eq(schema.userCoinBalance.userId, userId));

    // 15. Delete shop purchase log
    await db.delete(schema.shopPurchaseLog).where(eq(schema.shopPurchaseLog.userId, userId));

    // 16. Delete user inventory
    await db.delete(schema.userInventory).where(eq(schema.userInventory.userId, userId));

    // 17. Delete post gifts (sent or received)
    await db.delete(schema.postGifts).where(
      or(
        eq(schema.postGifts.senderId, userId),
        eq(schema.postGifts.recipientId, userId)
      )
    );

    // 18. Delete top fan badges
    await db.delete(schema.topFanBadges).where(eq(schema.topFanBadges.userId, userId));

    // 19. Delete campaign pledges
    await db.delete(schema.campaignPledges).where(eq(schema.campaignPledges.userId, userId));

    // 20. Delete campaign donations
    await db.delete(schema.campaignDonations).where(eq(schema.campaignDonations.userId, userId));

    // 21. Delete campaigns created by user
    await db.delete(schema.campaigns).where(eq(schema.campaigns.createdByUserId, userId));

    // 22. Delete messages (sent or received)
    await db.delete(schema.messages).where(
      or(
        eq(schema.messages.fromUserId, userId),
        eq(schema.messages.toUserId, userId)
      )
    );

    // 23. Delete conversations (participant1 or participant2)
    await db.delete(schema.conversations).where(
      or(
        eq(schema.conversations.participant1Id, userId),
        eq(schema.conversations.participant2Id, userId)
      )
    );

    // 24. Delete auto message queue
    await db.delete(schema.autoMessageQueue).where(eq(schema.autoMessageQueue.userId, userId));

    // 25. Delete reports filed by user
    await db.delete(schema.reports).where(eq(schema.reports.reportedByUserId, userId));

    // 26. Delete reports resolved by user (if admin)
    await db.delete(schema.reports).where(eq(schema.reports.resolvedByAdminId, userId));

    // 27. Delete media uploads
    await db.delete(schema.mediaUploads).where(eq(schema.mediaUploads.userId, userId));

    // 28. Delete maxelpay sessions
    await db.delete(schema.maxelpaySessions).where(eq(schema.maxelpaySessions.userId, userId));

    // 29. Delete notifications
    await db.delete(schema.notifications).where(eq(schema.notifications.userId, userId));

    // 30. Delete notifications where user is actor
    await db.delete(schema.notifications).where(eq(schema.notifications.actorId, userId));

    // 31. Delete user profile settings
    await db.delete(schema.userProfileSettings).where(eq(schema.userProfileSettings.userId, userId));

    // 32. Delete user privacy settings
    await db.delete(schema.userPrivacySettings).where(eq(schema.userPrivacySettings.userId, userId));

    // 33. Delete user notification preferences
    await db.delete(schema.userNotificationPrefs).where(eq(schema.userNotificationPrefs.userId, userId));

    // 34. Delete user appearance settings
    await db.delete(schema.userAppearanceSettings).where(eq(schema.userAppearanceSettings.userId, userId));

    // 35. Delete user active sessions
    await db.delete(schema.userActiveSessions).where(eq(schema.userActiveSessions.userId, userId));

    // 36. Delete creator application
    await db.delete(schema.creatorApplication).where(eq(schema.creatorApplication.userId, userId));

    // 37. Delete ai settings
    await db.delete(schema.aiSettings).where(eq(schema.aiSettings.creatorUserId, userId));

    // 38. Delete user login streak
    await db.delete(schema.userLoginStreak).where(eq(schema.userLoginStreak.userId, userId));

    // 39. Delete login claim log
    await db.delete(schema.loginClaimLog).where(eq(schema.loginClaimLog.userId, userId));

    // 40. Delete milestone claim log
    await db.delete(schema.milestoneClaimLog).where(eq(schema.milestoneClaimLog.userId, userId));

    // 41. Delete user weekly tasks
    await db.delete(schema.userWeeklyTasks).where(eq(schema.userWeeklyTasks.userId, userId));

    // 42. Delete user season progress
    await db.delete(schema.userSeasonProgress).where(eq(schema.userSeasonProgress.userId, userId));

    // 43. Delete reward claims
    await db.delete(schema.rewardClaims).where(eq(schema.rewardClaims.userId, userId));

    // 44. Delete user pass reward claims
    await db.delete(schema.userPassRewardClaims).where(eq(schema.userPassRewardClaims.userId, userId));

    // 45. Delete user quest progress
    await db.delete(schema.userQuestProgress).where(eq(schema.userQuestProgress.userId, userId));

    // 46. Delete user quest post views
    await db.delete(schema.userQuestPostViews).where(eq(schema.userQuestPostViews.userId, userId));

    // 47. Delete status XP log
    await db.delete(schema.statusXpLog).where(eq(schema.statusXpLog.userId, userId));

    // 48. Delete featured creator reward media
    await db.delete(schema.featuredCreatorRewardMedia).where(eq(schema.featuredCreatorRewardMedia.userId, userId));

    // 49. Delete fan pass VIP membership
    await db.delete(schema.fanPassVipMembers).where(eq(schema.fanPassVipMembers.userId, userId));

    // 50. Delete user's sessions
    await db.delete(schema.session).where(eq(schema.session.userId, userId));

    // 51. Delete user's accounts
    await db.delete(schema.account).where(eq(schema.account.userId, userId));

    // 52. Delete user's verification records
    await db.delete(schema.verification).where(eq(schema.verification.identifier, session.user.email));

    // 53. Delete user's profile
    await db.delete(schema.profiles).where(eq(schema.profiles.id, userId));

    // 54. Delete user's agency (if they have one)
    await db.delete(schema.agencies).where(eq(schema.agencies.userId, userId));

    // 55. Delete user's creator record (if they have one) - this will cascade to posts, etc.
    await db.delete(schema.creators).where(eq(schema.creators.userId, userId));

    // 56. Finally, delete the user
    await db.delete(schema.user).where(eq(schema.user.id, userId));

    console.log(`[DeleteAccount] User ${userId} deleted successfully`);

    return NextResponse.json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (err) {
    console.error("[DeleteAccount] Error:", err);
    return NextResponse.json(
      { error: "Failed to delete account" },
      { status: 500 }
    );
  }
}
