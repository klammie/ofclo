// app/dashboard/user/fan-pass/page.tsx
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import FanPassDash from "@/components/fan-pass/FanpassDash";
import { getFanPassPageData } from "@/lib/fan-pass-live.service";

const BORDER = "rgba(124,58,237,0.14)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

export default async function FansPassPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const params = await searchParams;

  // ── Fetch profile avatar + season data in parallel ─────────────────────────
  // The session user often has `image: null` while the real picture lives on
  // the profiles row — resolve it here so the Fan Pass (overview hero,
  // leaderboard podium, sticky rank bar) shows the actual profile photo.
  const [profileRows, data] = await Promise.all([
    db
      .select({ avatarUrl: profiles.avatarUrl })
      .from(profiles)
      .where(eq(profiles.id, session.user.id))
      .limit(1),
    getFanPassPageData(session.user.id),
  ]);
  const profileRow = profileRows[0];

  if (!data.season) {
    return (
      <div
        className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-6 text-center"
        style={{ fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif" }}
      >
        <style>{`@keyframes fpFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }`}</style>
        <div
          className="flex size-20 items-center justify-center rounded-3xl border text-4xl"
          style={{
            background: "rgba(124,58,237,0.07)",
            borderColor: BORDER,
            animation: "fpFloat 4s ease-in-out infinite",
          }}
        >
          🎟️
        </div>
        <div>
          <h1 className="text-[22px] font-extrabold tracking-[-0.02em]" style={{ color: TEXT }}>
            No Active Season
          </h1>
          <p className="mt-2 max-w-xs text-[13px] leading-relaxed" style={{ color: MUTED }}>
            The agency hasn&apos;t started a Fan Pass season yet. Check back soon!
          </p>
        </div>
      </div>
    );
  }

  return (
    <FanPassDash
      season={data.season}
      initialPassData={data.passData}
      initialRewards={data.rewards}
      initialDayConfig={data.dayConfig}
      initialMilestones={data.milestones}
      initialLeaderboard={data.leaderboard}
      defaultTab={params.tab}
      user={{
        id:    session.user.id,
        name:  session.user.name ?? "Fan",
        image: session.user.image ?? profileRow?.avatarUrl ?? null,
        isVip: data.isVip,
      }}
    />
  );
}

export const metadata = {
  title: "Fan Pass - Fanzluv",
  description: "Earn XP, unlock rewards, climb the leaderboard",
};