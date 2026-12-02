// app/dashboard/agency/layout.tsx
// Server component — reads the impersonation cookie and conditionally
// renders the ImpersonationBanner at the very top of every agency page.
import { cookies } from "next/headers";
import { db } from "@/db";
import { user, profiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ImpersonationBanner } from "@/components/agency/ImpersonationBanner";
import { verifyImpersonationState } from "@/lib/auth/impersonation";

export default async function AgencyLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const impersonation = verifyImpersonationState(
    cookieStore.get("impersonation_state")?.value,
  );
  const impersonatingUserId = impersonation?.impersonatingUserId ?? null;

  // Look up the impersonated creator's name for the banner
  let creatorName: string | undefined;
  if (impersonatingUserId) {
    try {
      const [row] = await db
        .select({ name: user.name, username: profiles.username })
        .from(user)
        .leftJoin(profiles, eq(profiles.id, user.id))
        .where(eq(user.id, impersonatingUserId))
        .limit(1);
      creatorName = row?.name ?? row?.username ?? undefined;
    } catch {}
  }

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 antialiased">
      {impersonatingUserId && <ImpersonationBanner creatorName={creatorName} />}
      {children}
    </div>
  );
}