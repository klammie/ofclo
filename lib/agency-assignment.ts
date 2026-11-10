import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { agencies, agencyCreators, creators } from "@/db/schema";

export async function getDefaultAgencyId(): Promise<string> {
  const [agency] = await db
    .select({ id: agencies.id })
    .from(agencies)
    .orderBy(asc(agencies.createdAt), asc(agencies.id))
    .limit(1);

  if (!agency) {
    throw new Error("No default agency exists. Create an agency before adding creators.");
  }

  return agency.id;
}

export async function linkCreatorToAgency(creatorId: string, agencyId: string): Promise<void> {
  await db
    .update(creators)
    .set({ agencyId, updatedAt: new Date() })
    .where(eq(creators.id, creatorId));

  await db
    .insert(agencyCreators)
    .values({ agencyId, creatorId })
    .onConflictDoNothing();
}
