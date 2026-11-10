import { db } from "@/db";
import {
  seasonTasks,
  userQuestProgress,
  fanPassSeasons,
  tips,
} from "@/db/schema";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { awardXp } from "@/lib/fan-pass.service";
import { grantStatusXp } from "@/lib/status-xp.service";
import { grantCoinsWithBooster } from "@/lib/shop-boosters.service";
import { getTodaysSeasonTasks, todayKey } from "@/lib/season-quest-rotation";

function inferActionType(title: string): string | null {
  const task = title.toLowerCase();
  if (task.includes("like")) return "like_post";
  if (task.includes("comment")) return "comment_post";
  if (task.includes("purchase") && task.includes("gift")) return "purchase_gift";
  if (task.includes("gift")) return "send_gift";
  if (task.includes("subscribe")) return "subscribe";
  if (task.includes("bookmark")) return "bookmark_post";
  if (task.includes("share")) return "share_post";
  if (task.includes("login") || task.includes("log in") || task.includes("streak")) return "login";
  if (task.includes("view") || task.includes("watch")) return "view_post";
  if (task.includes("visit") || task.includes("profile")) return "view_profile";
  if (task.includes("message") || task.includes("reply")) return "send_message";
  if (task.includes("mystery box") || task.includes("open")) return "open_mystery_box";
  if (task.includes("ppv")) return "purchase_ppv";
  if (task.includes("purchase")) return "shop_purchase";
  if (task.includes("tip")) return "tip_creator";
  if (task.includes("refer")) return "refer_friend";
  if (task.includes("poll") || task.includes("vote")) return "vote_poll";
  if (task.includes("custom request") || task.includes("request")) return "unlock_request";
  return null;
}

function inferTarget(title: string): number {
  const match = title.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : 1;
}

async function applyQuestReward(
  userId: string,
  task: { id: number; xpReward: number; coinReward: number; seasonId: number },
): Promise<number> {
  if (task.coinReward > 0) {
    await grantCoinsWithBooster(userId, task.coinReward);
  }

  if (task.xpReward <= 0) return 0;

  const { xpAwarded } = await awardXp(userId, task.seasonId, task.xpReward);
  await grantStatusXp(userId, xpAwarded, "fan_pass_quest", String(task.id), "Daily quest completed");
  return xpAwarded;
}

async function incrementStreakQuest(
  userId: string,
  seasonId: number,
  task: typeof seasonTasks.$inferSelect,
  target: number,
  reset: string,
) {
  const resetKey = `streak:${task.id}`;
  let progress = await db.query.userQuestProgress.findFirst({
    where: and(
      eq(userQuestProgress.userId, userId),
      eq(userQuestProgress.taskId, task.id),
      eq(userQuestProgress.resetKey, resetKey),
    ),
  });

  if (!progress) {
    await db.insert(userQuestProgress).values({
      userId,
      seasonId,
      taskId: task.id,
      actionType: "login",
      current: 1,
      target,
      isCompleted: target <= 1,
      completedAt: target <= 1 ? new Date() : null,
      resetKey,
    }).onConflictDoNothing();
    progress = await db.query.userQuestProgress.findFirst({
      where: and(
        eq(userQuestProgress.userId, userId),
        eq(userQuestProgress.taskId, task.id),
        eq(userQuestProgress.resetKey, resetKey),
      ),
    });
    if (progress?.current === 1 && progress.updatedAt.toISOString().slice(0, 10) === reset) {
      return target <= 1 ? progress : null;
    }
  }

  if (!progress || progress.isCompleted) return null;

  const lastLoginDay = progress.updatedAt.toISOString().slice(0, 10);
  if (lastLoginDay === reset) return null;

  const yesterday = new Date(`${reset}T00:00:00.000Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const nextCurrent = lastLoginDay === yesterday.toISOString().slice(0, 10)
    ? progress.current + 1
    : 1;
  const now = new Date();
  const [updated] = await db.update(userQuestProgress)
    .set({
      current: nextCurrent,
      target,
      isCompleted: nextCurrent >= target,
      completedAt: nextCurrent >= target ? now : null,
      updatedAt: now,
    })
    .where(and(
      eq(userQuestProgress.id, progress.id),
      eq(userQuestProgress.updatedAt, progress.updatedAt),
      eq(userQuestProgress.isCompleted, false),
    ))
    .returning();

  return updated?.isCompleted ? updated : null;
}

export async function recordQuestAction(
  userId: string,
  actionType: string,
): Promise<{ completed: string[]; statusXpAwarded: number }> {
  const completed: string[] = [];
  let statusXpAwarded = 0;

  try {
    const activeSeason = await db.query.fanPassSeasons.findFirst({
      where: eq(fanPassSeasons.status, "active"),
    });
    if (!activeSeason) return { completed, statusXpAwarded };

    const tasks = await getTodaysSeasonTasks(activeSeason.id);
    const matchingTasks = tasks.filter((task) => inferActionType(task.title) === actionType);
    const reset = todayKey();

    for (const task of matchingTasks) {
      const target = inferTarget(task.title);
      let justCompleted: boolean;

      if (task.title.toLowerCase().includes("streak")) {
        justCompleted = Boolean(await incrementStreakQuest(
          userId,
          activeSeason.id,
          task,
          target,
          reset,
        ));
      } else {
        await db.insert(userQuestProgress).values({
          userId,
          seasonId: activeSeason.id,
          taskId: task.id,
          actionType: actionType as typeof userQuestProgress.$inferInsert.actionType,
          current: 0,
          target,
          isCompleted: false,
          resetKey: reset,
        }).onConflictDoNothing();

        const now = new Date();
        const baseConditions = and(
          eq(userQuestProgress.userId, userId),
          eq(userQuestProgress.taskId, task.id),
          eq(userQuestProgress.resetKey, reset),
          eq(userQuestProgress.isCompleted, false),
          lt(userQuestProgress.current, target),
        );
        const isDistinctCreatorQuest = actionType === "tip_creator"
          && task.title.toLowerCase().includes("different");
        let progress: typeof userQuestProgress.$inferSelect | undefined;

        if (isDistinctCreatorQuest) {
          const dayStart = new Date(`${reset}T00:00:00.000Z`);
          const creatorTips = await db.select({ creatorId: tips.toCreatorId })
            .from(tips)
            .where(and(
              eq(tips.fromUserId, userId),
              eq(tips.status, "completed"),
              gte(tips.createdAt, dayStart),
            ));
          const distinctCreatorCount = new Set(creatorTips.map((tip) => tip.creatorId)).size;
          const reachedTarget = distinctCreatorCount >= target;
          [progress] = await db.update(userQuestProgress)
            .set({
              current: Math.min(distinctCreatorCount, target),
              isCompleted: reachedTarget,
              completedAt: reachedTarget ? now : null,
              updatedAt: now,
            })
            .where(baseConditions)
            .returning();
        } else {
          [progress] = await db.update(userQuestProgress)
            .set({
              current: sql`CASE WHEN ${userQuestProgress.current} + 1 >= ${target} THEN ${target} ELSE ${userQuestProgress.current} + 1 END`,
              isCompleted: sql`${userQuestProgress.current} + 1 >= ${target}`,
              completedAt: sql`CASE WHEN ${userQuestProgress.current} + 1 >= ${target} THEN ${now} ELSE NULL END`,
              updatedAt: now,
            })
            .where(baseConditions)
            .returning();
        }

        justCompleted = progress?.isCompleted ?? false;
      }

      if (!justCompleted) continue;

      statusXpAwarded += await applyQuestReward(userId, {
        id: task.id,
        xpReward: task.xpReward,
        coinReward: task.coinReward,
        seasonId: activeSeason.id,
      });
      await db.update(userQuestProgress)
        .set({ rewardClaimed: true, updatedAt: new Date() })
        .where(and(
          eq(userQuestProgress.userId, userId),
          eq(userQuestProgress.taskId, task.id),
          eq(userQuestProgress.resetKey, task.title.toLowerCase().includes("streak") ? `streak:${task.id}` : reset),
        ));
      completed.push(task.title);
    }
  } catch (error) {
    console.warn("[recordQuestAction] non-fatal error:", error);
  }

  return { completed, statusXpAwarded };
}
