// app/api/agency/messages/ai/toggle/route.ts
import { NextRequest, NextResponse } from "next/server";
import { assertRole } from "@/lib/auth/guard";
import { updateAiMode, getAiSettings } from "@/lib/queries/ai";

export async function POST(req: NextRequest) {
  const { session, error } = await assertRole(req, "agency");
  if (error) return error;

  try {
    const { creatorUserId, mode } = await req.json();

    if (!creatorUserId || !["manual", "auto"].includes(mode)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    await updateAiMode(creatorUserId, mode);
    const settings = await getAiSettings(creatorUserId);

    return NextResponse.json({ success: true, mode: settings.mode });
  } catch (err) {
    console.error("[AI Toggle] Error:", err);
    return NextResponse.json({ error: "Failed to update AI mode" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { session, error } = await assertRole(req, "agency");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const creatorUserId = searchParams.get("creatorUserId");

  if (!creatorUserId) {
    return NextResponse.json({ error: "Missing creatorUserId" }, { status: 400 });
  }

  const settings = await getAiSettings(creatorUserId);
  return NextResponse.json({ mode: settings.mode });
}