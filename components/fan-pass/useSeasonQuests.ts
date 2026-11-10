"use client";

import { useEffect, useState } from "react";
import type { Quest, QuestCategory } from "@/lib/types";

interface SeasonTask {
  id: number | string;
  title?: string | null;
  label?: string | null;
  description?: string | null;
  icon?: string | null;
  xpReward?: number | string | null;
  coinReward?: number | string | null;
  tier?: string | null;
}

interface TaskResponse {
  tasks?: SeasonTask[];
}

interface QuestProgress {
  current?: number;
  target?: number;
  isCompleted?: boolean;
}

interface ProgressResponse {
  progress?: Record<string, QuestProgress>;
}

export function useSeasonQuests(seasonId: number | string) {
  const [quests, setQuests] = useState<Quest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadQuests() {
      setLoading(true);
      setError(null);

      try {
        const [taskResponse, progressResponse] = await Promise.all([
          fetch(`/api/fan-pass/season/tasks?seasonId=${seasonId}`),
          fetch(`/api/fan-pass/season/quest-progress?seasonId=${seasonId}`),
        ]);

        if (!taskResponse.ok || !progressResponse.ok) {
          throw new Error("Failed to load daily quests");
        }

        const [taskData, progressData] = await Promise.all([
          taskResponse.json() as Promise<TaskResponse>,
          progressResponse.json() as Promise<ProgressResponse>,
        ]);
        const progressMap = progressData.progress ?? {};

        const mapped: Quest[] = (taskData.tasks ?? []).map((task) => {
          const liveProgress = progressMap[String(task.id)];
          const current = liveProgress?.current ?? 0;
          const target =
            liveProgress?.target ??
            (parseInt((task.title?.match(/\d+/) ?? ["1"])[0], 10) || 1);
          const isDone = liveProgress?.isCompleted ?? false;

          return {
            id: String(task.id),
            title: task.title ?? task.label ?? "Quest",
            description: task.description ?? "",
            icon: task.icon ?? "🎯",
            category: "daily" as QuestCategory,
            xpReward: Number(task.xpReward) || 0,
            coinReward: Number(task.coinReward) || 0,
            isVipBonus: task.tier === "premium",
            status: isDone ? "completed" : "active",
            progress: target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0,
            current,
            target,
            expiresAt: null,
          };
        });

        if (!cancelled) setQuests(mapped);
      } catch (cause) {
        console.error("[useSeasonQuests] fetch error:", cause);
        if (!cancelled) {
          setQuests([]);
          setError("Unable to load quests right now.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadQuests();
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadQuests();
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [seasonId]);

  return { quests, loading, error };
}
