import { db } from "@/db";
import {
  seasonTasks,
  userWeeklyTasks,
  userSeasonProgress,
  rewardClaims,
  seasonXpResetLog,
  fanPassSeasons,
  passRewardTrack,
  userCoinBalance,
  userPassRewardClaims,
  userLoginStreak,
} from "@/db/schema";
import { safeJsonParse } from "@/lib/utils/safe-json";
import { eq, and, sql, inArray, isNull, isNotNull } from "drizzle-orm";
import type {
  DailyTaskBundle,
  AssignedTask,
  RewardWindow,
  WindowedReward,
} from "@/lib/types";
import { applyXpBooster, grantCoinsWithBooster } from "@/lib/shop-boosters.service";
import { getUserIsFanPassVip } from "@/lib/fanpass-vip-status.service";

// ─── Week boundaries (Mon 00:00 UTC → Sun 23:59 UTC) ─────────────────────────

function getWeekBounds(date = new Date()): { start: Date; end: Date } {
  const d = new Date(date);
  const day = d.getUTCDay(); // 0=Sun, 1=Mon…
  const diff = day === 0 ? -6 : 1 - day; // Monday offset
  const start = new Date(d);
  start.setUTCDate(d.getUTCDate() + diff);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);
  return { start, end };
}

function getDayBounds(date = new Date()): { start: Date; end: Date } {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setUTCHours(23, 59, 59, 999);
  return { start, end };
}

// ─── Get or create user season progress ──────────────────────────────────────

export async function getOrCreateSeasonProgress(userId: string, seasonId: number) {
  const existing = await db.query.userSeasonProgress.findFirst({
    where: and(eq(userSeasonProgress.userId, userId), eq(userSeasonProgress.seasonId, seasonId)),
  });
  if (existing) return existing;

  const [created] = await db.insert(userSeasonProgress)
    .values({ userId, seasonId })
    .returning();
  return created;
}

// ─── Get active season ────────────────────────────────────────────────────────

export async function getActiveSeason() {
  return db.query.fanPassSeasons.findFirst({
    where: eq(fanPassSeasons.status, "active"),
  });
}

// ─── Get a user's daily task bundle ──────────────────────────────────────────
export async function getDailyTasks(userId: string, seasonId: number, isVip: boolean): Promise<DailyTaskBundle> {
  const { start: dayStart, end: dayEnd } = getDayBounds();

  // Keep the daily selection stable across requests and devices.
  let assignment = await db.query.userWeeklyTasks.findFirst({
    where: and(
      eq(userWeeklyTasks.userId, userId),
      eq(userWeeklyTasks.seasonId, seasonId),
      eq(userWeeklyTasks.weekStartDate, dayStart),
    ),
  });

  if (!assignment) {
    const allTasks = await db.query.seasonTasks.findMany({
      where: and(
        eq(seasonTasks.seasonId, seasonId),
        eq(seasonTasks.type, "weekly"),
        eq(seasonTasks.isActive, true),
      ),
    });

    const shuffledTasks = [...allTasks];
    for (let i = shuffledTasks.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledTasks[i], shuffledTasks[j]] = [shuffledTasks[j], shuffledTasks[i]];
    }
    const assignedIds = shuffledTasks.slice(0, 3).map((task) => task.id);

    const [created] = await db.insert(userWeeklyTasks).values({
      userId,
      seasonId,
      weekStartDate:   dayStart,
      weekEndDate:     dayEnd,
      assignedTaskIds: JSON.stringify(assignedIds),
      completionState: JSON.stringify({}),
    }).onConflictDoNothing().returning();

    assignment = created ?? await db.query.userWeeklyTasks.findFirst({
      where: and(
        eq(userWeeklyTasks.userId, userId),
        eq(userWeeklyTasks.seasonId, seasonId),
        eq(userWeeklyTasks.weekStartDate, dayStart),
      ),
    });
    if (!assignment) throw new Error("Unable to create daily task assignment");
  }

  const assignedIds: number[] = safeJsonParse(assignment.assignedTaskIds, []) as number[];
  const completionState: Record<string, string | null> = safeJsonParse(assignment.completionState, {}) as Record<string, string | null>;

  const taskRows = assignedIds.length > 0
    ? await db.query.seasonTasks.findMany({ where: inArray(seasonTasks.id, assignedIds) })
    : [];
  const taskById = new Map(taskRows.map((task) => [task.id, task]));
  const tasks: AssignedTask[] = assignedIds.flatMap((id) => {
    const task = taskById.get(id);
    if (!task) return [];
    const completedAt = completionState[String(task.id)] ?? null;
    const isLocked = task.tier === "premium" && !isVip;
    return [{
      id: task.id,
      taskId: task.id,
      title: task.title,
      description: task.description,
      icon: task.icon,
      xpReward: task.xpReward,
      coinReward: task.coinReward,
      tier: task.tier,
      type: task.type,
      isCompleted: !isLocked && !!completedAt,
      completedAt: isLocked ? null : completedAt,
      isDefault: false,
      progress: !isLocked && completedAt ? 100 : 0,
      progressLabel: isLocked ? "VIP Only" : completedAt ? "Done!" : "0%",
    }];
  });

  return {
    tasks,
    dayStartDate: dayStart.toISOString(),
    dayEndDate:   dayEnd.toISOString(),
  };
}

// ─── Complete a task ──────────────────────────────────────────────────────────

export async function completeTask(userId: string, seasonId: number, taskId: number): Promise<{ xpGained: number; coinGained: number }> {
  const { start: dayStart } = getDayBounds();
  const assignment = await db.query.userWeeklyTasks.findFirst({
    where: and(
      eq(userWeeklyTasks.userId, userId),
      eq(userWeeklyTasks.seasonId, seasonId),
      eq(userWeeklyTasks.weekStartDate, dayStart),
    ),
  });
  if (!assignment) throw new Error("NO_ASSIGNMENT");

  const assignedIds: number[] = safeJsonParse(assignment.assignedTaskIds, []) as number[];
  if (!assignedIds.includes(taskId)) throw new Error("TASK_NOT_ASSIGNED");

  const task = await db.query.seasonTasks.findFirst({
    where: and(
      eq(seasonTasks.id, taskId),
      eq(seasonTasks.seasonId, seasonId),
      eq(seasonTasks.isActive, true),
    ),
  });
  if (!task) throw new Error("TASK_NOT_FOUND");
  if (task.tier === "premium") {
    const progress = await getOrCreateSeasonProgress(userId, seasonId);
    if (!progress.isVip) throw new Error("VIP_ONLY");
  }

  const completionState: Record<string, string | null> = safeJsonParse(assignment.completionState, {}) as Record<string, string | null>;
  if (completionState[String(taskId)]) throw new Error("ALREADY_COMPLETED");

  completionState[String(taskId)] = new Date().toISOString();

  await db.update(userWeeklyTasks)
    .set({ completionState: JSON.stringify(completionState), updatedAt: new Date() })
    .where(eq(userWeeklyTasks.id, assignment.id));

  // Get task details for XP/coin reward
  const xp   = task.xpReward;
  const coin = task.coinReward;

  // Award XP
  const xpResult = await awardXp(userId, seasonId, xp);

  // Award coins
  if (coin > 0) {
    await grantCoinsWithBooster(userId, coin);
  }

  return { xpGained: xpResult.xpAwarded, coinGained: coin };
}

// ─── Award XP + level up ──────────────────────────────────────────────────────

export async function awardXp(userId: string, seasonId: number, xp: number): Promise<{ newLevel: number; leveledUp: boolean; xpAwarded: number }> {
  const progress = await getOrCreateSeasonProgress(userId, seasonId);
  const season   = await db.query.fanPassSeasons.findFirst({ where: eq(fanPassSeasons.id, seasonId) });
  const xpPerLevel = season?.xpPerLevel ?? 200;
  const maxLevel   = season?.maxLevel   ?? 100;

  const isVip = await getUserIsFanPassVip(userId, seasonId);
  const xpAwarded = await applyXpBooster(userId, xp * (isVip ? 2 : 1));
  const newTotalXp = progress.totalXp + xpAwarded;
  const newLevel   = Math.min(Math.floor(newTotalXp / xpPerLevel) + 1, maxLevel);
  const leveledUp  = newLevel > progress.level;

  await db.update(userSeasonProgress)
    .set({ totalXp: newTotalXp, level: newLevel, updatedAt: new Date() })
    .where(and(eq(userSeasonProgress.userId, userId), eq(userSeasonProgress.seasonId, seasonId)));

  await db.insert(userLoginStreak)
    .values({ userId, seasonId, totalXpEarned: xpAwarded, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: [userLoginStreak.userId, userLoginStreak.seasonId],
      set: {
        totalXpEarned: sql`${userLoginStreak.totalXpEarned} + ${xpAwarded}`,
        updatedAt: new Date(),
      },
    });

  return { newLevel, leveledUp, xpAwarded };
}

// ─── Get windowed reward track ────────────────────────────────────────────────
// Only returns the 2 past, 1 current, 2 upcoming milestones (5 total)

export async function getRewardWindow(userId: string, seasonId: number): Promise<RewardWindow> {
  const progress = await getOrCreateSeasonProgress(userId, seasonId);
  const season   = await db.query.fanPassSeasons.findFirst({ where: eq(fanPassSeasons.id, seasonId) });
  const xpPerLevel = season?.xpPerLevel ?? 200;
  const currentLevel = progress.level;

  // Fetch levels: [currentLevel-2 … currentLevel+2]
  const minLevel = Math.max(2, currentLevel - 2);
  const maxLevel = currentLevel + 2;

  const allRewards = await db.query.passRewardTrack.findMany({
    where: and(
      eq(passRewardTrack.seasonId, seasonId),
    ),
    orderBy: (t, { asc }) => [asc(t.level)],
  });

  // Filter to window
  const windowRewards = allRewards.filter((r) => r.level >= minLevel && r.level <= maxLevel);

  // Get claimed reward IDs
  const [claimed, legacyClaims] = await Promise.all([
    db.query.rewardClaims.findMany({
      where: and(eq(rewardClaims.userId, userId), eq(rewardClaims.seasonId, seasonId)),
    }),
    db.query.userPassRewardClaims.findMany({
      where: and(
        eq(userPassRewardClaims.userId, userId),
        eq(userPassRewardClaims.seasonId, seasonId),
      ),
    }),
  ]);
  const claimedIds = new Set([...claimed, ...legacyClaims].map((claim) => claim.rewardId));

  // XP within current level
  const xpIntoCurrentLevel = progress.totalXp - ((currentLevel - 1) * xpPerLevel);
  const progressPercent    = Math.min(Math.round((xpIntoCurrentLevel / xpPerLevel) * 100), 100);

  const rewards: WindowedReward[] = windowRewards.map((r) => ({
    reward: {
      id:           r.id,
      seasonId:     r.seasonId,
      level:        r.level,
      tier:         r.tier as "free" | "vip",
      icon:         r.icon,
      label:        r.label,
      description:  r.description,
      rewardType:   r.rewardType as any,
      rewardAmount: r.rewardAmount,
      isVipOnly:    r.isVipOnly,
      rarity:       r.rarity as any,
      sortOrder:    r.sortOrder,
    },
    state:     r.level < currentLevel ? "past" : r.level === currentLevel ? "current" : "upcoming",
    isClaimed: claimedIds.has(r.id),
  }));

  return {
    rewards,
    userLevel:       currentLevel,
    userXp:          progress.totalXp,
    xpToNextLevel:   xpPerLevel - xpIntoCurrentLevel,
    progressPercent,
  };
}

// ─── Claim a reward ───────────────────────────────────────────────────────────

export async function claimReward(userId: string, seasonId: number, rewardId: number): Promise<void> {
  // Check not already claimed
  const existing = await db.query.rewardClaims.findFirst({
    where: and(eq(rewardClaims.userId, userId), eq(rewardClaims.rewardId, rewardId)),
  });
  if (existing) throw new Error("ALREADY_CLAIMED");

  // Check user has reached the level
  const reward   = await db.query.passRewardTrack.findFirst({ where: eq(passRewardTrack.id, rewardId) });
  const progress = await getOrCreateSeasonProgress(userId, seasonId);
  if (!reward || reward.level < 2 || progress.level < reward.level) throw new Error("NOT_REACHED");

  await db.insert(rewardClaims).values({ userId, seasonId, rewardId });

  // Grant the reward (coins only for now — extend for other types)
  if (reward.rewardType === "coins") {
    await db.update(userCoinBalance)
      .set({
        balance:       sql`${userCoinBalance.balance} + ${reward.rewardAmount}`,
        lifetimeEarned: sql`${userCoinBalance.lifetimeEarned} + ${reward.rewardAmount}`,
        updatedAt:     new Date(),
      })
      .where(eq(userCoinBalance.userId, userId));
  }
}

// ─── XP Reset (call when a season ends) ──────────────────────────────────────
// Snapshots final XP/level into finalXp/finalLevel then zeroes out totalXp + level

export async function resetSeasonXp(seasonId: number): Promise<number> {
  // Snapshot all users' final XP before reset
  await db.update(userSeasonProgress)
    .set({
      finalXp: userSeasonProgress.totalXp,
      finalLevel: userSeasonProgress.level,
      totalXp: 0,
      level: 1,
      resetAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(
      eq(userSeasonProgress.seasonId, seasonId),
      isNull(userSeasonProgress.resetAt),
    ));

  // Count affected rows
  const [{ count: affected }] = await db.select({ count: sql<number>`COUNT(*)` })
    .from(userSeasonProgress)
    .where(and(
      eq(userSeasonProgress.seasonId, seasonId),
      isNotNull(userSeasonProgress.resetAt),
    ));

  // Log the reset
  await db.insert(seasonXpResetLog).values({
    seasonId,
    affectedUsers: affected,
  });

  return affected;
}

// ─── Update streak progress (call on daily login claim) ──────────────────────

export async function updateStreakTask(userId: string, seasonId: number, newStreak: number): Promise<void> {
  const { start: weekStart } = getWeekBounds();

  const assignment = await db.query.userWeeklyTasks.findFirst({
    where: and(
      eq(userWeeklyTasks.userId, userId),
      eq(userWeeklyTasks.seasonId, seasonId),
      eq(userWeeklyTasks.weekStartDate, weekStart),
    ),
  });
  if (!assignment) return;

  const clampedStreak = Math.min(newStreak, 7);
  const completed     = clampedStreak >= 7 && !assignment.streakCompleted;

  await db.update(userWeeklyTasks)
    .set({
      streakProgress:  clampedStreak,
      streakCompleted: clampedStreak >= 7,
      updatedAt:       new Date(),
    })
    .where(eq(userWeeklyTasks.id, assignment.id));

  if (completed) {
    // Award streak task XP + coins
    const streakTask = await db.query.seasonTasks.findFirst({
      where: and(eq(seasonTasks.seasonId, seasonId), eq(seasonTasks.type, "streak")),
    });
    await awardXp(userId, seasonId, streakTask?.xpReward ?? 200);
    if ((streakTask?.coinReward ?? 0) > 0) {
      await grantCoinsWithBooster(userId, streakTask!.coinReward);
    }
  }
}