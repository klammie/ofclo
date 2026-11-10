import { db } from "@/db";
import {
  shopItems,
  userInventory,
  shopPurchaseLog,
  userCoinBalance,
  userWallet,
} from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { MYSTERY_BOXES, type ShopItem, type PurchaseResponse } from "@/lib/types";
import { grantStatusXp, STATUS_XP_REWARDS } from "@/lib/status-xp.service";

const VIP_SHOP_ITEMS: (typeof shopItems.$inferInsert)[] = [
  {
    id: "vip_pass_monthly", name: "1 Month VIP Fan Pass",
    description: "Claim VIP-only rewards, earn 2× XP on tasks, and enjoy exclusive fan perks for 30 days.",
    icon: "💎", type: "vip_pass", category: "vip", rarity: "rare",
    coinPrice: 1499, isCoinsOnly: true, isRealMoneyOnly: false,
    isFeatured: true, isLimitedTime: false, sortOrder: 0,
  },
  {
    id: "vip_pass_3_months", name: "3 Months VIP Fan Pass",
    description: "Stay in the spotlight with three months of VIP-only rewards, 2× task XP, and exclusive fan perks.",
    icon: "💎", type: "vip_pass", category: "vip", rarity: "epic",
    coinPrice: 3897, isCoinsOnly: true, isRealMoneyOnly: false,
    isFeatured: false, isLimitedTime: false, sortOrder: 1,
  },
  {
    id: "vip_pass_yearly", name: "1 Year VIP Fan Pass",
    description: "Make it a full year of VIP-only rewards, 2× task XP, and all-access fan perks.",
    icon: "💎", type: "vip_pass", category: "vip", rarity: "legendary",
    coinPrice: 11988, isCoinsOnly: true, isRealMoneyOnly: false,
    isFeatured: false, isLimitedTime: false, sortOrder: 2,
  },
];

const MYSTERY_BOX_SHOP_ITEMS: (typeof shopItems.$inferInsert)[] = MYSTERY_BOXES.map((box, sortOrder) => ({
  id: `mystery_box_${box.id}`,
  name: box.name,
  description: box.description,
  icon: box.icon,
  type: "mystery_box",
  category: "mystery_boxes",
  rarity: box.id === "creator" || box.id === "gifts_badges" ? "common" : "rare",
  coinPrice: box.coinPrice,
  realPriceCents: null,
  isCoinsOnly: true,
  isRealMoneyOnly: false,
  isFeatured: false,
  isLimitedTime: false,
  isActive: true,
  sortOrder: 62 + sortOrder,
}));

const RARITY_MYSTERY_BOX_SHOP_ITEMS: (typeof shopItems.$inferInsert)[] = [
  {
    id: "mystery_box_creator_epic", name: "Creator Box", category: "mystery_boxes",
    description: "High chance of unlocking an epic creator account",
    icon: "🎤", type: "mystery_box", rarity: "epic",
    coinPrice: 699, isCoinsOnly: true, isRealMoneyOnly: false,
    isFeatured: false, isLimitedTime: false, sortOrder: 65,
  },
  {
    id: "mystery_box_creator_legendary", name: "Creator Box", category: "mystery_boxes",
    description: "High chance of unlocking a legendary creator account.",
    icon: "🌟", type: "mystery_box", rarity: "legendary",
    coinPrice: 999, isCoinsOnly: true, isRealMoneyOnly: false,
    isFeatured: true, isLimitedTime: false, sortOrder: 66,
  },
  {
    id: "mystery_box_gifts_badges_epic", name: "Gifts & Badge Box", category: "mystery_boxes",
    description: "Contains either an epic gift or an epic badge. Which will you get?",
    icon: "💝", type: "mystery_box", rarity: "epic",
    coinPrice: 299, isCoinsOnly: true, isRealMoneyOnly: false,
    isFeatured: false, isLimitedTime: false, sortOrder: 67,
  },
  {
    id: "mystery_box_gifts_badges_legendary", name: "Gifts & Badge Box", category: "mystery_boxes",
    description: "Guaranteed legendary drop — either a top-tier gift or the rarest badge.",
    icon: "👑", type: "mystery_box", rarity: "legendary",
    coinPrice: 599, isCoinsOnly: true, isRealMoneyOnly: false,
    isFeatured: true, isLimitedTime: false, sortOrder: 68,
  },
  {
    id: "mystery_box_std", name: "Mystery Box", category: "mystery_boxes",
    description: "A surprise reward, could be coins a badge or a booster",
    icon: "🎲", type: "mystery_box", rarity: "common",
    coinPrice: 189, isCoinsOnly: true, isRealMoneyOnly: false,
    isFeatured: false, isLimitedTime: false, sortOrder: 69,
  },
  {
    id: "mystery_box_premium", name: "Mystery Box", category: "mystery_boxes",
    description: "Contains a random legendary gift or badge, with a chance to unlock the VIP Fan Pass.",
    icon: "🔮", type: "mystery_box", rarity: "legendary",
    coinPrice: 899, isCoinsOnly: true, isRealMoneyOnly: false,
    isFeatured: false, isLimitedTime: false, sortOrder: 70,
  },
  {
    id: "mystery_box_power", name: "Power Box", category: "mystery_boxes",
    description: "Contains an epic booster or streak freeze. Could score a 3× multiplier!",
    icon: "🚀", type: "mystery_box", rarity: "epic",
    coinPrice: 249, isCoinsOnly: true, isRealMoneyOnly: false,
    isFeatured: false, isLimitedTime: false, sortOrder: 71,
  },
];

// ─── Get or create coin balance ───────────────────────────────────────────────
export async function getUserCoinBalance(userId: string): Promise<number> {
  const row = await db.query.userCoinBalance.findFirst({
    where: eq(userCoinBalance.userId, userId),
  });
  if (row) return row.balance;

  const streak = await db.query.userLoginStreak?.findFirst({
    where: eq((await import("@/db/schema")).userLoginStreak.userId, userId),
  });
  const initial = streak?.totalCoinsEarned ?? 0;

  await db.insert(userCoinBalance).values({
    userId,
    balance: initial,
    lifetimeEarned: initial,
    lifetimeSpent: 0,
  }).onConflictDoNothing();

  return initial;
}

// ─── Get user inventory map (itemId → quantity) ───────────────────────────────
async function getUserInventory(userId: string): Promise<Map<string, number>> {
  try {
    const rows = await db
      .select({
        itemId:   userInventory.itemId,
        quantity: userInventory.quantity,
      })
      .from(userInventory)
      .where(eq(userInventory.userId, userId));
    return new Map(rows.map((r) => [r.itemId, r.quantity]));
  } catch (e: any) {
    console.warn("[getUserInventory] failed, returning empty:", e?.message);
    return new Map();
  }
}

// ─── Get all active shop items ────────────────────────────────────────────────
export async function getShopItems(userId: string): Promise<ShopItem[]> {
  await db.insert(shopItems).values([...VIP_SHOP_ITEMS, ...MYSTERY_BOX_SHOP_ITEMS, ...RARITY_MYSTERY_BOX_SHOP_ITEMS]).onConflictDoUpdate({
    target: shopItems.id,
    set: {
      name: sql`excluded.name`,
      description: sql`excluded.description`,
      icon: sql`excluded.icon`,
      type: sql`excluded.type`,
      category: sql`excluded.category`,
      rarity: sql`excluded.rarity`,
      coinPrice: sql`excluded.coin_price`,
      realPriceCents: sql`excluded.real_price_cents`,
      isCoinsOnly: sql`excluded.is_coins_only`,
      isRealMoneyOnly: sql`excluded.is_real_money_only`,
      isFeatured: sql`excluded.is_featured`,
      isLimitedTime: sql`excluded.is_limited_time`,
      isActive: true,
      sortOrder: sql`excluded.sort_order`,
    },
  });

  const [items, inventory, balance] = await Promise.all([
    db.query.shopItems.findMany({
      where: eq(shopItems.isActive, true),
      orderBy: (t, { asc, desc }) => [desc(t.isFeatured), asc(t.sortOrder)],
    }),
    getUserInventory(userId),
    getUserCoinBalance(userId),
  ]);

  return items.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    icon: item.icon,
    type: item.type as any,
    category: item.category as any,
    rarity: item.rarity as any,
    coinPrice: item.coinPrice,
    realPrice: item.realPriceCents ?? undefined,
    isCoinsOnly: item.isCoinsOnly,
    isRealMoneyOnly: item.isRealMoneyOnly,
    isFeatured: item.isFeatured,
    isLimitedTime: item.isLimitedTime,
    expiresAt: item.expiresAt?.toISOString(),
    stock: item.stock ?? undefined,
    boosterMultiplier: item.boosterMultiplier ?? undefined,
    boosterDurationHours: item.boosterDurationHours ?? undefined,
    owned: inventory.has(item.id),
    quantity: inventory.get(item.id) ?? 0,
  }));
}

// ─── Purchase with coins ──────────────────────────────────────────────────────
export async function purchaseWithCoins(
  userId: string,
  itemId: string
): Promise<PurchaseResponse> {
  const item = await db.query.shopItems.findFirst({
    where: and(eq(shopItems.id, itemId), eq(shopItems.isActive, true)),
  });
  if (!item) throw new Error("ITEM_NOT_FOUND");
  if (item.isRealMoneyOnly) throw new Error("ITEM_NOT_FOUND");

  if (item.stock !== null && item.stock <= 0) throw new Error("OUT_OF_STOCK");

  const balance = await getUserCoinBalance(userId);
  if (balance < item.coinPrice) throw new Error("INSUFFICIENT_COINS");

  const nonStackable: string[] = ["badge", "vip_pass", "emote"];
  if (nonStackable.includes(item.type)) {
    const existing = await db.query.userInventory.findFirst({
      where: and(eq(userInventory.userId, userId), eq(userInventory.itemId, itemId)),
    });
    if (existing) throw new Error("ALREADY_OWNED");
  }

  const newBalance = balance - item.coinPrice;

  // 1. Deduct coins
  await Promise.all([
    db
      .insert(userCoinBalance)
      .values({ userId, balance: newBalance, lifetimeEarned: 0, lifetimeSpent: item.coinPrice })
      .onConflictDoUpdate({
        target: userCoinBalance.userId,
        set: {
          balance:       sql`${userCoinBalance.balance} - ${item.coinPrice}`,
          lifetimeSpent: sql`${userCoinBalance.lifetimeSpent} + ${item.coinPrice}`,
          updatedAt:     new Date(),
        },
      }),
    db
      .update(userWallet)
      .set({
        coinsBalance:  sql`${userWallet.coinsBalance} - ${item.coinPrice}`,
        lifetimeSpent: sql`${userWallet.lifetimeSpent} + ${item.coinPrice}`,
        updatedAt:     new Date(),
      })
      .where(eq(userWallet.userId, userId)),
  ]);

  // 2. Add to inventory
  const existingInv = await db.query.userInventory.findFirst({
    where: and(eq(userInventory.userId, userId), eq(userInventory.itemId, itemId)),
  });

  if (existingInv) {
    await db
      .update(userInventory)
      .set({ quantity: existingInv.quantity + 1 })
      .where(and(eq(userInventory.userId, userId), eq(userInventory.itemId, itemId)));
  } else {
    await db.insert(userInventory).values({
      userId,
      itemId,
      quantity: 1,
    });
  }

  // 3. Decrement stock if limited
  if (item.stock !== null) {
    await db
      .update(shopItems)
      .set({ stock: item.stock - 1 })
      .where(eq(shopItems.id, itemId));
  }

  // 4. Log purchase
  const [purchaseLog] = await db.insert(shopPurchaseLog).values({
    userId,
    itemId,
    currency: "coins",
    coinAmount: item.coinPrice,
    coinsAfterPurchase: newBalance,
  }).returning({ id: shopPurchaseLog.id });

  const statusXpAwarded = purchaseLog && await grantStatusXp(
    userId,
    STATUS_XP_REWARDS.shopPurchase,
    "shop_purchase",
    String(purchaseLog.id),
    `Purchased ${item.name} from the shop`,
  );

  return {
    success: true,
    statusXpAwarded: statusXpAwarded ? STATUS_XP_REWARDS.shopPurchase : 0,
    item: {
      id: item.id,
      name: item.name,
      description: item.description,
      icon: item.icon,
      type: item.type as any,
      category: item.category as any,
      rarity: item.rarity as any,
      coinPrice: item.coinPrice,
      isCoinsOnly: item.isCoinsOnly,
      isRealMoneyOnly: item.isRealMoneyOnly,
      isFeatured: item.isFeatured,
      isLimitedTime: item.isLimitedTime,
      owned: true,
      quantity: (existingInv?.quantity ?? 0) + 1,
    },
    newCoinBalance: newBalance,
    message: `${item.name} purchased! ${item.coinPrice} coins spent.`,
  };
}

// ─── Seed default shop catalog ────────────────────────────────────────────────
export async function seedShopItems() {
  const items = [
    // ── Featured / VIP ──────────────────────────────────────────────────────
    ...VIP_SHOP_ITEMS,
    ...MYSTERY_BOX_SHOP_ITEMS,
    ...RARITY_MYSTERY_BOX_SHOP_ITEMS,

    // ── Boosters ────────────────────────────────────────────────────────────
    {
      id: "booster_xp_2x_24h", name: "2× XP Booster", category: "boosters",
      description: "Double all XP earned from tasks and logins for 24 hours.",
      icon: "⚡", type: "booster_xp", rarity: "rare",
      coinPrice: 150, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: true, isLimitedTime: false,
      boosterMultiplier: 2, boosterDurationHours: 24, sortOrder: 1,
    },
    {
      id: "booster_xp_3x_12h", name: "3× XP Booster", category: "boosters",
      description: "Triple your XP gains for a 12-hour power session.",
      icon: "🚀", type: "booster_xp", rarity: "epic",
      coinPrice: 299, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false,
      boosterMultiplier: 3, boosterDurationHours: 12, sortOrder: 2,
    },
    {
      id: "booster_coin_2x_24h", name: "2× Coin Booster", category: "boosters",
      description: "Earn double coins from every action for 24 hours.",
      icon: "💰", type: "booster_coin", rarity: "rare",
      coinPrice: 299, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false,
      boosterMultiplier: 2, boosterDurationHours: 24, sortOrder: 3,
    },
    {
      id: "booster_coin_3x_12h", name: "3× Coin Booster", category: "boosters",
      description: "Earn triple coins from every action for 12 hours.",
      icon: "💰", type: "booster_coin", rarity: "rare",
      coinPrice: 399, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false,
      boosterMultiplier: 3, boosterDurationHours: 12, sortOrder: 4,
    },

    // ── Streak Freezes ──────────────────────────────────────────────────────
    {
      id: "streak_freeze_x1", name: "Streak Freeze", category: "freezes",
      description: "Protect your login streak for one missed day.",
      icon: "🛡️", type: "streak_freeze", rarity: "common",
      coinPrice: 99, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 4,
    },
    {
      id: "streak_freeze_x3", name: "Streak Freeze × 3", category: "freezes",
      description: "Bundle of 3 streak freezes — stock up and never lose your streak.",
      icon: "🧊", type: "streak_freeze", rarity: "rare",
      coinPrice: 149, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 5,
    },

    // ── Badges · Common ─────────────────────────────────────────────────────
    {
      id: "badge_star", name: "Star Badge", category: "badges",
      description: "A shining star badge for your profile.",
      icon: "⭐", type: "badge", rarity: "common",
      coinPrice: 20, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 6,
    },
    {
      id: "badge_heart", name: "Heart Badge", category: "badges",
      description: "Wear your heart on your sleeve. Literally.",
      icon: "❤️", type: "badge", rarity: "common",
      coinPrice: 50, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 7,
    },
    {
      id: "badge_bolt", name: "Lightning Badge", category: "badges",
      description: "For fans who strike fast and never miss a drop.",
      icon: "⚡", type: "badge", rarity: "common",
      coinPrice: 65, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 8,
    },
    {
      id: "badge_moon", name: "Moon Badge", category: "badges",
      description: "A quiet glow for the night-owl supporters.",
      icon: "🌙", type: "badge", rarity: "common",
      coinPrice: 75, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 9,
    },
    {
      id: "badge_leaf", name: "Leaf Badge", category: "badges",
      description: "Calm, grounded, and always growing.",
      icon: "🍃", type: "badge", rarity: "common",
      coinPrice: 80, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 10,
    },
    {
      id: "badge_music", name: "Music Badge", category: "badges",
      description: "For the fans who live for the beat.",
      icon: "🎶", type: "badge", rarity: "common",
      coinPrice: 90, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 11,
    },

    // ── Badges · Rare ───────────────────────────────────────────────────────
    {
      id: "badge_flame", name: "Flame Badge", category: "badges",
      description: "Show off your fire — a permanent flame badge on your profile.",
      icon: "🔥", type: "badge", rarity: "rare",
      coinPrice: 99, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 12,
    },
    {
      id: "badge_wolf", name: "Wolf Badge", category: "badges",
      description: "Loyal, fierce, and always running with the pack.",
      icon: "🐺", type: "badge", rarity: "rare",
      coinPrice: 120, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 13,
    },
    {
      id: "badge_eagle", name: "Eagle Badge", category: "badges",
      description: "Soaring above the rest. Sharp-eyed supporter.",
      icon: "🦅", type: "badge", rarity: "rare",
      coinPrice: 150, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 14,
    },
    {
      id: "badge_sun", name: "Sun Badge", category: "badges",
      description: "Radiating positive energy wherever you go.",
      icon: "☀️", type: "badge", rarity: "rare",
      coinPrice: 180, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 15,
    },
    {
      id: "badge_anchor", name: "Anchor Badge", category: "badges",
      description: "Steady and dependable. You've been here since day one.",
      icon: "⚓", type: "badge", rarity: "rare",
      coinPrice: 199, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 16,
    },
    {
      id: "badge_ghost", name: "Ghost Badge", category: "badges",
      description: "You lurk, you watch, you support silently. We see you.",
      icon: "👻", type: "badge", rarity: "rare",
      coinPrice: 215, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 17,
    },
    {
      id: "badge_alien", name: "Alien Badge", category: "badges",
      description: "You're not like the others. And that's the point.",
      icon: "👽", type: "badge", rarity: "rare",
      coinPrice: 250, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 18,
    },

    // ── Badges · Epic ───────────────────────────────────────────────────────
    {
      id: "badge_crown", name: "Crown Badge", category: "badges",
      description: "The royalty badge. Reserved for true top fans.",
      icon: "👑", type: "badge", rarity: "epic",
      coinPrice: 299, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 19,
    },
    {
      id: "badge_phoenix", name: "Phoenix Badge", category: "badges",
      description: "Risen from the ashes. A true comeback story.",
      icon: "🐦‍🔥", type: "badge", rarity: "epic",
      coinPrice: 330, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 20,
    },
    {
      id: "badge_skull", name: "Skull Badge", category: "badges",
      description: "Fearless. Unstoppable. A little dangerous.",
      icon: "💀", type: "badge", rarity: "epic",
      coinPrice: 365, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 21,
    },
    {
      id: "badge_sword", name: "Sword Badge", category: "badges",
      description: "A warrior's mark. You fight for your favourite creators.",
      icon: "⚔️", type: "badge", rarity: "epic",
      coinPrice: 380, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 22,
    },
    {
      id: "badge_galaxy", name: "Galaxy Badge", category: "badges",
      description: "Infinite support across infinite content.",
      icon: "🌌", type: "badge", rarity: "epic",
      coinPrice: 400, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 23,
    },
    {
      id: "badge_dragon_eye", name: "Dragon Eye Badge", category: "badges",
      description: "All-seeing. All-knowing. Nothing escapes your gaze.",
      icon: "🐲", type: "badge", rarity: "epic",
      coinPrice: 450, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 24,
    },

    // ── Badges · Legendary ──────────────────────────────────────────────────
    {
      id: "badge_diamond", name: "Diamond Badge", category: "badges",
      description: "Ultra rare. Only the most dedicated fans can afford this.",
      icon: "💎", type: "badge", rarity: "legendary",
      coinPrice: 549, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 25,
    },
    {
      id: "badge_og", name: "OG Badge", category: "badges",
      description: "You were here before it was cool. Permanent flex.",
      icon: "🏅", type: "badge", rarity: "legendary",
      coinPrice: 599, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: true, isLimitedTime: true, sortOrder: 26,
    },
    {
      id: "badge_infinity", name: "Infinity Badge", category: "badges",
      description: "Boundless loyalty. No cap, no end.",
      icon: "♾️", type: "badge", rarity: "legendary",
      coinPrice: 620, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 27,
    },
    {
      id: "badge_royal_seal", name: "Royal Seal Badge", category: "badges",
      description: "Stamped with authority. You don't follow trends — you set them.",
      icon: "🔱", type: "badge", rarity: "legendary",
      coinPrice: 699, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 28,
    },
    {
      id: "badge_comet", name: "Comet Badge", category: "badges",
      description: "Once-in-a-lifetime energy. A rare streak across the sky.",
      icon: "☄️", type: "badge", rarity: "legendary",
      coinPrice: 799, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: true, sortOrder: 29,
    },

    // ── Gifts · Tier 1 – Cheap (1 – 55 coins) ──────────────────────────────
    {
      id: "gift_thumbs_up", name: "Thumbs Up", category: "gifts",
      description: "A quick show of appreciation.",
      icon: "👍", type: "gift", rarity: "common",
      coinPrice: 1, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 30,
    },
    {
      id: "gift_wink", name: "Wink", category: "gifts",
      description: "A cheeky little wink to let them know you're watching.",
      icon: "😉", type: "gift", rarity: "common",
      coinPrice: 7, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 31,
    },
    {
      id: "gift_coffee", name: "Coffee", category: "gifts",
      description: "Buy your favourite creator a virtual coffee.",
      icon: "☕", type: "gift", rarity: "common",
      coinPrice: 15, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 32,
    },
    {
      id: "gift_clap", name: "Round of Applause", category: "gifts",
      description: "Give them a well-deserved round of applause.",
      icon: "👏", type: "gift", rarity: "common",
      coinPrice: 9, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 33,
    },
    {
      id: "gift_rose", name: "Rose", category: "gifts",
      description: "Send a rose to your favourite creator.",
      icon: "🌹", type: "gift", rarity: "common",
      coinPrice: 5, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 34,
    },
    {
      id: "gift_kiss", name: "Kiss", category: "gifts",
      description: "Blow a kiss their way.",
      icon: "💋", type: "gift", rarity: "common",
      coinPrice: 39, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 35,
    },
    {
      id: "gift_butterfly", name: "Butterfly", category: "gifts",
      description: "A delicate butterfly to brighten their day.",
      icon: "🦋", type: "gift", rarity: "common",
      coinPrice: 29, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 36,
    },
    {
      id: "gift_cupcake", name: "Cupcake", category: "gifts",
      description: "A little treat for someone sweet.",
      icon: "🧁", type: "gift", rarity: "common",
      coinPrice: 55, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 37,
    },

    // ── Gifts · Tier 2 – Mid (75 – 250 coins) ──────────────────────────────
    {
      id: "gift_champagne", name: "Champagne", category: "gifts",
      description: "Pop a bottle — it's time to celebrate!",
      icon: "🍾", type: "gift", rarity: "rare",
      coinPrice: 75, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 38,
    },
    {
      id: "gift_sunset", name: "Sunset", category: "gifts",
      description: "A beautiful sunset, just for them.",
      icon: "🌅", type: "gift", rarity: "rare",
      coinPrice: 85, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 39,
    },
    {
      id: "gift_heart", name: "Golden Heart", category: "gifts",
      description: "Send a glowing golden heart. They'll know you care.",
      icon: "💛", type: "gift", rarity: "rare",
      coinPrice: 99, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 40,
    },
    {
      id: "gift_teddy", name: "Teddy Bear", category: "gifts",
      description: "A cuddly companion for your favourite creator.",
      icon: "🧸", type: "gift", rarity: "rare",
      coinPrice: 119, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 41,
    },
    {
      id: "gift_bouquet", name: "Bouquet", category: "gifts",
      description: "A full bouquet of flowers. Now that's dedication.",
      icon: "💐", type: "gift", rarity: "rare",
      coinPrice: 179, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 42,
    },
    {
      id: "gift_music", name: "Serenade", category: "gifts",
      description: "Dedicate a song to the creator.",
      icon: "🎵", type: "gift", rarity: "rare",
      coinPrice: 149, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 43,
    },
    {
      id: "gift_fireworks", name: "Fireworks", category: "gifts",
      description: "Light up the sky with a fireworks display.",
      icon: "🎆", type: "gift", rarity: "rare",
      coinPrice: 199, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 44,
    },
    {
      id: "gift_star_burst", name: "Star Burst", category: "gifts",
      description: "An exploding star of admiration.",
      icon: "🌟", type: "gift", rarity: "rare",
      coinPrice: 249, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 45,
    },

    // ── Gifts · Tier 3 – Premium (250 – 600 coins) ────────────────────────
    {
      id: "gift_trophy", name: "Trophy", category: "gifts",
      description: "Gift a creator the ultimate fan trophy.",
      icon: "🏆", type: "gift", rarity: "epic",
      coinPrice: 299, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 46,
    },
    {
      id: "gift_diamond_ring", name: "Diamond Ring", category: "gifts",
      description: "A sparkling diamond ring. The ultimate commitment.",
      icon: "💍", type: "gift", rarity: "epic",
      coinPrice: 599, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 47,
    },
    {
      id: "gift_rocket", name: "Rocket", category: "gifts",
      description: "Send their content to the moon!",
      icon: "🚀", type: "gift", rarity: "epic",
      coinPrice: 280, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 48,
    },
    {
      id: "gift_crown", name: "Crown", category: "gifts",
      description: "Crown them royalty. They've earned it.",
      icon: "👑", type: "gift", rarity: "epic",
      coinPrice: 349, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 49,
    },
    {
      id: "gift_lion", name: "Lion", category: "gifts",
      description: "The queen of the jungle, for the queen of your feed.",
      icon: "🦁", type: "gift", rarity: "epic",
      coinPrice: 499, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 50,
    },
    {
      id: "gift_unicorn", name: "Unicorn", category: "gifts",
      description: "A magical unicorn because they're one of a kind.",
      icon: "🦄", type: "gift", rarity: "epic",
      coinPrice: 549, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 51,
    },
    {
      id: "gift_sports_car", name: "Sports Car", category: "gifts",
      description: "Vroom vroom. They just got a brand-new ride.",
      icon: "🏎️", type: "gift", rarity: "epic",
      coinPrice: 399, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 52,
    },

    // ── Gifts · Tier 4 – Legendary (600 – 2 000 coins) ────────────────────
    {
      id: "gift_private_jet", name: "Private Jet", category: "gifts",
      description: "First-class, no layovers. You just sent them flying.",
      icon: "✈️", type: "gift", rarity: "legendary",
      coinPrice: 649, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 53,
    },
    {
      id: "gift_diamond_shower", name: "Diamond Shower", category: "gifts",
      description: "A rain of pure diamonds. Absolutely legendary.",
      icon: "💎", type: "gift", rarity: "legendary",
      coinPrice: 1499, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: true, isLimitedTime: false, sortOrder: 54,
    },
    {
      id: "gift_castle", name: "Castle", category: "gifts",
      description: "A whole castle. They're officially royalty now.",
      icon: "🏰", type: "gift", rarity: "legendary",
      coinPrice: 899, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 55,
    },
    {
      id: "gift_galaxy", name: "Galaxy", category: "gifts",
      description: "An entire galaxy, named after them.",
      icon: "🌌", type: "gift", rarity: "legendary",
      coinPrice: 1199, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: false, sortOrder: 56,
    },
    {
      id: "gift_dragon", name: "Dragon", category: "gifts",
      description: "The rarest creature in existence. The ultimate flex.",
      icon: "🐉", type: "gift", rarity: "legendary",
      coinPrice: 999, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: true, isLimitedTime: false, sortOrder: 57,
    },

    // ── Gifts · Seasonal / Limited-time ─────────────────────────────────────
    {
      id: "gift_snowflake", name: "Snowflake", category: "gifts",
      description: "A winter wonderland in a single flake.",
      icon: "❄️", type: "gift", rarity: "rare",
      coinPrice: 80, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: true, sortOrder: 58,
    },
    {
      id: "gift_pumpkin", name: "Pumpkin", category: "gifts",
      description: "Spooky season vibes.",
      icon: "🎃", type: "gift", rarity: "rare",
      coinPrice: 120, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: true, sortOrder: 59,
    },
    {
      id: "gift_heart_arrow", name: "Cupid's Arrow", category: "gifts",
      description: "Straight through the heart. Happy Valentine's!",
      icon: "💘", type: "gift", rarity: "rare",
      coinPrice: 150, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: true, sortOrder: 60,
    },
    {
      id: "gift_easter_egg", name: "Easter Egg", category: "gifts",
      description: "A surprise hiding in plain sight.",
      icon: "🥚", type: "gift", rarity: "common",
      coinPrice: 4, isCoinsOnly: true, isRealMoneyOnly: false,
      isFeatured: false, isLimitedTime: true, sortOrder: 61,
    },

  ];

  await db.insert(shopItems).values(items as any).onConflictDoNothing();
  console.log(`Seeded ${items.length} shop items ✓`);
}