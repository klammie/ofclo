import { db } from "@/db";
import { agencies, agencyCreators, creators } from "@/db/schema";
import { and, eq, isNull } from "drizzle-orm";

export async function getManagedCreatorByUserId(
  agencyUserId: string,
  creatorUserId: string,
) {
  const [agency] = await db
    .select({ id: agencies.id })
    .from(agencies)
    .where(eq(agencies.userId, agencyUserId))
    .limit(1);
  if (!agency) return null;

  const [creator] = await db
    .select({ id: creators.id, userId: creators.userId })
    .from(creators)
    .where(eq(creators.userId, creatorUserId))
    .limit(1);
  if (!creator) return null;

  const [relationship] = await db
    .select({ id: agencyCreators.id })
    .from(agencyCreators)
    .where(
      and(
        eq(agencyCreators.agencyId, agency.id),
        eq(agencyCreators.creatorId, creator.id),
        isNull(agencyCreators.archivedAt),
      ),
    )
    .limit(1);

  return relationship ? { agency, creator } : null;
}
