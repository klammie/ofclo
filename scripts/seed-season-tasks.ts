// scripts/seed-season-tasks.ts
// Run with: npx tsx scripts/seed-season-tasks.ts
import { db } from "@/db";
import { seasonTasks } from "@/db/schema";
import { SEASON_TASK_DEFAULTS } from "@/lib/season-task-defaults";

const SEASON_ID = 1; // change to your active season id

async function seed() {
  console.log(`Seeding ${SEASON_TASK_DEFAULTS.length} tasks for season ${SEASON_ID}...`);
  for (const task of SEASON_TASK_DEFAULTS) {
    await db.insert(seasonTasks).values({
      seasonId:    SEASON_ID,
      title:       task.title,
      description: "",
      icon:        task.icon,
      xpReward:    task.xpReward,
      coinReward:  task.coinReward,
      tier:        task.tier,
      type:        "weekly" as any,
      isActive:    true,
      sortOrder:   task.sortOrder,
    }).onConflictDoNothing();
  }
  console.log("Done.");
  process.exit(0);
}

seed().catch((e) => { console.error(e); process.exit(1); });