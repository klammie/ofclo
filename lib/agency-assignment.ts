import { and, asc, eq } from "drizzle-orm";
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

  const existingMembership = await db
    .select({ id: agencyCreators.id })
    .from(agencyCreators)
    .where(and(
      eq(agencyCreators.agencyId, agencyId),
      eq(agencyCreators.creatorId, creatorId),
    ))
    .limit(1);

  if (existingMembership[0]) {
    await db
      .update(agencyCreators)
      .set({ archivedAt: null })
      .where(and(
        eq(agencyCreators.agencyId, agencyId),
        eq(agencyCreators.creatorId, creatorId),
      ));
  } else {
    await db.insert(agencyCreators).values({ agencyId, creatorId });
  }
}
