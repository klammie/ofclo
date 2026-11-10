import { config } from "dotenv";
import { createClient } from "@libsql/client/web";
import { drizzle } from "drizzle-orm/libsql/web";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "../db/schema";

config({ path: ".env.local" });
config({ path: ".env" });

async function main() {
  const configuredUrl = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!configuredUrl || !authToken) {
    throw new Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN before migrating.");
  }

  const url = configuredUrl.replace(/^libsql:\/\//, "https://");
  if (!url.startsWith("https://")) {
    throw new Error("TURSO_DATABASE_URL must point to a remote Turso database.");
  }

  const client = createClient({ url, authToken });
  const db = drizzle({ client, schema });

  try {
    await migrate(db, { migrationsFolder: "./drizzle-turso" });
    console.log("Turso migrations applied successfully.");
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("Turso migration failed:", error);
  process.exitCode = 1;
});