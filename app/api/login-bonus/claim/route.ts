import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { claimDailyReward } from "@/lib/login-bonus.service";
import { getUserIsFanPassVip } from "@/lib/fanpass-vip-status.service";
import type { ApiError } from "@/lib/types";
import { recordQuestAction } from "@/lib/quest-progress.service";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    const err: ApiError = { error: "Unauthorized", code: "UNAUTHORIZED" };
    return NextResponse.json(err, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const seasonId = parseInt(body.seasonId ?? "1");

  try {
    const isVip = await getUserIsFanPassVip(session.user.id, seasonId);
    const result = await claimDailyReward(session.user.id, seasonId, isVip);
    await recordQuestAction(session.user.id, "login");
    return NextResponse.json(result);
  } catch (e: any) {
    if (e.message === "ALREADY_CLAIMED") {
      const err: ApiError = {
        error: "Already claimed today's reward.",
        code: "ALREADY_CLAIMED",
      };
      return NextResponse.json(err, { status: 409 });
    }
    if (e.message === "VIP_ONLY_REWARD") {
      const err: ApiError = {
        error: "This reward is exclusive to VIP Pass members. Upgrade to claim it.",
        code: "VIP_ONLY_REWARD" as any,
      };
      return NextResponse.json(err, { status: 403 });
    }
    console.error("[POST /api/login-bonus/claim]", e);
    const err: ApiError = { error: "Server error", code: "SERVER_ERROR" };
    return NextResponse.json(err, { status: 500 });
  }
}