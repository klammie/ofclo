//npx tsx --env-file=.env scripts/seed-wallet.ts



import "dotenv/config";
import { db } from "../db";
import { coinPackages } from "../db/schema";
import { seedCoinPackages } from "../lib/wallet.service";

async function main() {
  console.log("🔄 Clearing existing coin packages…");
  await db.delete(coinPackages);

  console.log("🌱 Seeding coin packages…");
  await seedCoinPackages();

  console.log("✅ Done!");
  process.exit(0);
}

main().catch((e) => {
  console.error("❌ Seed failed:", e);
  process.exit(1);
});