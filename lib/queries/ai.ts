// lib/queries/ai.ts
import { db } from "@/db";
import { aiSettings, messages } from "@/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";

export async function getAiSettings(creatorUserId: string) {
  const [settings] = await db
    .select()
    .from(aiSettings)
    .where(eq(aiSettings.creatorUserId, creatorUserId))
    .limit(1);

  if (!settings) {
    // Create default settings
    const [newSettings] = await db
      .insert(aiSettings)
      .values({
        creatorUserId,
        mode: "manual",
      })
      .returning();
    return newSettings;
  }

  return settings;
}

export async function updateAiMode(creatorUserId: string, mode: "manual" | "auto") {
  await db
    .insert(aiSettings)
    .values({ creatorUserId, mode })
    .onConflictDoUpdate({
      target: aiSettings.creatorUserId,
      set: { mode, updatedAt: new Date() },
    });
}

export async function recordPpvOffer(creatorUserId: string) {
  await db
    .update(aiSettings)
    .set({
      ppvOfferedAt: new Date(),
      ppvOfferCount: sql`${aiSettings.ppvOfferCount} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(aiSettings.creatorUserId, creatorUserId));
}

export async function getConversationHistory(
  creatorUserId: string,
  subscriberUserId: string,
  limit = 15
) {
  return db
    .select()
    .from(messages)
    .where(
      sql`
        (${messages.fromUserId} = ${creatorUserId} AND ${messages.toUserId} = ${subscriberUserId})
        OR (${messages.fromUserId} = ${subscriberUserId} AND ${messages.toUserId} = ${creatorUserId})
      `
    )
    .orderBy(desc(messages.createdAt))
    .limit(limit);
}