/**
 * Run once to seed all default shop items.
 *
 *   npx tsx --env-file=.env scripts/seed-shop.ts
 */
import "dotenv/config";
import { seedShopItems } from "../lib/shop.service";
import { db } from "@/db";
import { shopItems } from "@/db/schema";

async function main() {
  console.log("Seeding shop items…");
  await db.delete(shopItems);
  await seedShopItems();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });