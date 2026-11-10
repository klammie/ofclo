import { auth } from "@/lib/auth";
import { db } from "@/db";
import { agencies } from "@/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import AgencyFanPassDashboard from "@/components/agency/fan-pass/AgencyFanPassDashboard";

async function assertAgencyRole(userId: string) {
  const [agency] = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(eq(agencies.userId, userId))
    .limit(1);

  return Boolean(agency);
}

export default async function AgencyFanPassPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");

  const isAgency = await assertAgencyRole(session.user.id);
  if (!isAgency) redirect("/dashboard");

  return <AgencyFanPassDashboard />;
}
