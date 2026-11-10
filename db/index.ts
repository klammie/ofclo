import { createClient } from "@libsql/client/web";
import { drizzle } from "drizzle-orm/libsql/web";
import * as schema from "./schema";

const configuredUrl = process.env.TURSO_DATABASE_URL;

if (!configuredUrl) {
	throw new Error("TURSO_DATABASE_URL must be set.");
}

if (!process.env.TURSO_AUTH_TOKEN) {
	throw new Error("TURSO_AUTH_TOKEN must be set.");
}

const url = configuredUrl.replace(/^libsql:\/\//, "https://");
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

export const db = drizzle({ client, schema });