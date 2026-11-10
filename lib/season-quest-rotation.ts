import { db } from "@/db";
import { seasonTasks } from "@/db/schema";
import { and, asc, eq } from "drizzle-orm";

const DAILY_QUEST_COUNT = 5;
const REMOVED_QUEST_TERMS = ["share", "sharing", "refer", "poll", "request"];

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function seededHash(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function seededShuffle<T>(items: T[], seed: number): T[] {
  const shuffled = [...items];
  let state = seed;
  const random = () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

export async function getTodaysSeasonTasks(seasonId: number) {
  const tasks = await db
    .select()
    .from(seasonTasks)
    .where(and(eq(seasonTasks.seasonId, seasonId), eq(seasonTasks.isActive, true)))
    .orderBy(asc(seasonTasks.sortOrder));
  const availableTasks = tasks.filter((task) => {
    const title = task.title.toLowerCase();
    return !REMOVED_QUEST_TERMS.some((term) => title.includes(term));
  });

  const streakTasks = availableTasks.filter((task) => task.title.toLowerCase().includes("streak"));
  const otherTasks = availableTasks.filter((task) => !streakTasks.includes(task));
  const shuffled = seededShuffle(otherTasks, seededHash(`${seasonId}-${todayKey()}`));
  const remainingSlots = Math.max(0, DAILY_QUEST_COUNT - streakTasks.length);

  return [...streakTasks, ...shuffled.slice(0, remainingSlots)];
}

export { todayKey };
