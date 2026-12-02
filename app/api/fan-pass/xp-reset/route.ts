import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";

export async function POST(req: NextRequest) {
  const { error } = await assertRole(req, "admin");
  if (error) return error;

  const { seasonId } = await req.json().catch(() => ({}));
  if (!seasonId) {
    return NextResponse.json({ error: "seasonId required" }, { status: 400 });
  }

  try {
    const { resetSeasonXp } = await import("@/lib/fan-pass.service");
    const affectedUsers = await resetSeasonXp(seasonId);
    return NextResponse.json({ success: true, affectedUsers });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
