// app/api/fan-pass/season/tasks/route.ts
// GET ?seasonId=xxx — returns TODAY's rotating daily quests for a season.
//
// Daily rotation logic: the agency can create as many tasks as they want for
// a season. Each day, a deterministic subset (size = DAILY_QUEST_COUNT) is
// selected based on the date, so every user sees the same quests on the same
// day, and the set changes automatically at midnight UTC without any cron job.

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getTodaysSeasonTasks, todayKey } from "@/lib/season-quest-rotation";

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const seasonId = searchParams.get("seasonId");

  if (!seasonId) return NextResponse.json({ error: "seasonId required" }, { status: 400 });

  const sid = parseInt(seasonId);
  if (isNaN(sid)) return NextResponse.json({ error: "Invalid seasonId" }, { status: 400 });

  try {
    const today = todayKey();
    const todaysTasks = await getTodaysSeasonTasks(sid);

    console.log(`[GET /api/fan-pass/season/tasks] seasonId=${sid} date=${today} → ${todaysTasks.length} daily tasks`);

    return NextResponse.json({ tasks: todaysTasks, rotatesOn: today });
  } catch (e: any) {
    console.error("[GET /api/fan-pass/season/tasks]", e?.message ?? e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}