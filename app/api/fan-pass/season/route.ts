import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getFanPassPageData } from "@/lib/fan-pass-live.service";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await getFanPassPageData(session.user.id);
    if (!data.season) {
      return NextResponse.json({ error: "No active season" }, { status: 404 });
    }

    return NextResponse.json({
      ...data.passData,
      rewards: data.rewards,
    });
  } catch (error) {
    console.error("[GET /api/fan-pass/season]", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
