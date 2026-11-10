import { config } from "dotenv";
import { createClient } from "@libsql/client/web";
import { drizzle } from "drizzle-orm/libsql/web";
import { asc } from "drizzle-orm";
import * as schema from "../db/schema";

config({ path: ".env.local" });
config({ path: ".env" });

async function main() {
  const configuredUrl = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!configuredUrl || !authToken) {
    throw new Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN before assigning creators.");
  }

  const url = configuredUrl.replace(/^libsql:\/\//, "https://");
  if (!url.startsWith("https://")) {
    throw new Error("TURSO_DATABASE_URL must point to a remote Turso database.");
  }

  const client = createClient({ url, authToken });
  const db = drizzle({ client, schema });

  try {
    const [agency] = await db
      .select({ id: schema.agencies.id })
      .from(schema.agencies)
      .orderBy(asc(schema.agencies.createdAt), asc(schema.agencies.id))
      .limit(1);

    if (!agency) {
      throw new Error("No agency exists. Create the agency record before assigning creators.");
    }

    const currentCreators = await db
      .select({ id: schema.creators.id })
      .from(schema.creators);

    await db
      .update(schema.creators)
      .set({ agencyId: agency.id, updatedAt: new Date() });

    for (let offset = 0; offset < currentCreators.length; offset += 200) {
      const membershipBatch = currentCreators.slice(offset, offset + 200).map(({ id }) => ({
        agencyId: agency.id,
        creatorId: id,
      }));

      if (membershipBatch.length > 0) {
        await db
          .insert(schema.agencyCreators)
          .values(membershipBatch)
          .onConflictDoNothing();
      }
    }

    console.log(`Linked ${currentCreators.length} creators to default agency ${agency.id}.`);
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("Failed to assign creators to the default agency:", error);
  process.exitCode = 1;
});
