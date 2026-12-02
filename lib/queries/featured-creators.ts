// lib/queries/featured-creators.ts
// Fetches the newest active creator, then one recent creator per rarity tier
// for the landing page creator showcase section.
// Called server-side from app/page.tsx on each request.

import { db } from "@/db";
import { creators, profiles, user } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";

export type FeaturedCreator = {
  id:              string;
  userId:          string;
  name:            string;
  username:        string;
  avatarUrl:       string | null;
  coverUrl:        string | null;
  subscriberCount: number;
  bio:             string | null;
  rarity:          "common" | "rare" | "epic" | "legendary";
  standardPrice:   number | null;
};

function getRarity(subscriberCount: number): FeaturedCreator["rarity"] {
  if (subscriberCount >= 10000) return "legendary";
  if (subscriberCount >= 1000)  return "epic";
  if (subscriberCount >= 100)   return "rare";
  return "common";
}

export async function getFeaturedCreators(): Promise<FeaturedCreator[]> {
  try {
    // Fetch all active creators with their profile
    const rows = await db
      .select({
        creatorId:       creators.id,
        userId:          creators.userId,
        name:            user.name,
        username:        profiles.username,
        avatarUrl:       profiles.avatarUrl,
        coverUrl:        profiles.coverUrl,
        subscriberCount: creators.subscriberCount,
        bio:             creators.bio,
        standardPrice:   creators.standardPrice,
      })
      .from(creators)
      .innerJoin(user,    eq(user.id,     creators.userId))
      .leftJoin(profiles, eq(profiles.id, creators.userId))
      .where(and(
        eq(creators.status, "active"),
        eq(creators.isArchived, false),
      ))
      .orderBy(desc(creators.createdAt));

    // Keep newest creators first within each tier.
    const byRarity: Record<string, FeaturedCreator[]> = {
      legendary: [],
      epic:      [],
      rare:      [],
      common:    [],
    };

    for (const row of rows) {
      const rarity = getRarity(row.subscriberCount ?? 0);
      byRarity[rarity].push({
        id:              row.creatorId,
        userId:          row.userId,
        name:            row.name,
        username:        row.username ?? row.name.toLowerCase().replace(/\s+/g, "_"),
        avatarUrl:       row.avatarUrl  ?? null,
        coverUrl:        row.coverUrl   ?? null,
        subscriberCount: row.subscriberCount ?? 0,
        bio:             row.bio        ?? null,
        rarity,
        standardPrice:   row.standardPrice != null ? Number(row.standardPrice) : null,
      });
    }

    // Always show the newest active creator first.
    const featured: FeaturedCreator[] = rows.length > 0
      ? [byRarity[getRarity(rows[0].subscriberCount ?? 0)][0]]
      : [];
    const used = new Set(featured.map((creator) => creator.id));

    // Then show the newest available creator from each remaining tier.
    for (const tier of ["legendary", "epic", "rare", "common"] as const) {
      const creator = byRarity[tier].find((candidate) => !used.has(candidate.id));
      if (creator && featured.length < 4) {
        featured.push(creator);
        used.add(creator.id);
      }
    }

    // Fill any remaining slots with the next newest creators.
    if (featured.length < 4) {
      for (const row of rows) {
        if (featured.length >= 4) break;
        const rarity = getRarity(row.subscriberCount ?? 0);
        const creator: FeaturedCreator = {
          id:              row.creatorId,
          userId:          row.userId,
          name:            row.name,
          username:        row.username ?? row.name.toLowerCase().replace(/\s+/g, "_"),
          avatarUrl:       row.avatarUrl  ?? null,
          coverUrl:        row.coverUrl   ?? null,
          subscriberCount: row.subscriberCount ?? 0,
          bio:             row.bio        ?? null,
          rarity,
          standardPrice:   row.standardPrice != null ? Number(row.standardPrice) : null,
        };
        if (!used.has(creator.id)) {
          featured.push(creator);
          used.add(creator.id);
        }
      }
    }

    return featured;
  } catch (e: any) {
    console.error("[getFeaturedCreators]", e?.message);
    return [];
  }
}