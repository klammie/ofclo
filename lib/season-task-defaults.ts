export interface SeasonTaskDefault {
  title: string;
  icon: string;
  xpReward: number;
  coinReward: number;
  tier: "free" | "premium";
  sortOrder: number;
}

export const SEASON_TASK_DEFAULTS: SeasonTaskDefault[] = [
  { title: "Like 3 posts", icon: "❤️", xpReward: 30, coinReward: 0, tier: "free", sortOrder: 0 },
  { title: "Like 5 posts", icon: "❤️", xpReward: 50, coinReward: 0, tier: "free", sortOrder: 1 },
  { title: "Leave a comment", icon: "💬", xpReward: 40, coinReward: 0, tier: "free", sortOrder: 2 },
  { title: "Leave 3 comments", icon: "💬", xpReward: 60, coinReward: 0, tier: "free", sortOrder: 3 },
  { title: "Bookmark a post", icon: "🔖", xpReward: 20, coinReward: 0, tier: "free", sortOrder: 4 },
  { title: "Bookmark 3 posts", icon: "🔖", xpReward: 40, coinReward: 0, tier: "free", sortOrder: 5 },
  { title: "View 5 posts", icon: "👀", xpReward: 25, coinReward: 0, tier: "free", sortOrder: 6 },
  { title: "View 10 posts", icon: "👀", xpReward: 45, coinReward: 0, tier: "free", sortOrder: 7 },
  { title: "Send a gift", icon: "🎁", xpReward: 120, coinReward: 1, tier: "free", sortOrder: 8 },
  { title: "Subscribe to a creator", icon: "⭐", xpReward: 200, coinReward: 2, tier: "free", sortOrder: 9 },
  { title: "Send a message", icon: "💌", xpReward: 30, coinReward: 0, tier: "free", sortOrder: 10 },
  { title: "Visit a creator profile", icon: "🔍", xpReward: 20, coinReward: 0, tier: "free", sortOrder: 11 },
  { title: "Purchase an item", icon: "🛍️", xpReward: 80, coinReward: 1, tier: "free", sortOrder: 12 },
  { title: "Open a mystery box", icon: "📦", xpReward: 80, coinReward: 1, tier: "free", sortOrder: 13 },
  { title: "Daily login", icon: "📅", xpReward: 20, coinReward: 0, tier: "free", sortOrder: 14 },
  { title: "Maintain a 3-day streak", icon: "🔥", xpReward: 45, coinReward: 1, tier: "free", sortOrder: 15 },
  { title: "VIP Daily Login", icon: "💎", xpReward: 120, coinReward: 1, tier: "premium", sortOrder: 16 },
  { title: "Like 10 posts", icon: "❤️", xpReward: 100, coinReward: 1, tier: "premium", sortOrder: 17 },
  { title: "Leave 5 comments", icon: "💬", xpReward: 120, coinReward: 1, tier: "premium", sortOrder: 18 },
  { title: "Send 3 gifts", icon: "🎁", xpReward: 250, coinReward: 1, tier: "premium", sortOrder: 19 },
  { title: "Message 3 creators", icon: "💬", xpReward: 50, coinReward: 0, tier: "free", sortOrder: 20 },
  { title: "Send 10 messages", icon: "💌", xpReward: 90, coinReward: 0, tier: "free", sortOrder: 21 },
  { title: "Reply to a creator's DM", icon: "↩️", xpReward: 35, coinReward: 0, tier: "free", sortOrder: 22 },
  { title: "Send 25 messages", icon: "💌", xpReward: 140, coinReward: 0, tier: "premium", sortOrder: 24 },
  { title: "Purchase a gift", icon: "🎀", xpReward: 55, coinReward: 1, tier: "free", sortOrder: 25 },
  { title: "Purchase PPV content", icon: "🔓", xpReward: 80, coinReward: 1, tier: "free", sortOrder: 26 },
  { title: "Purchase 3 PPV posts", icon: "🔓", xpReward: 250, coinReward: 3, tier: "premium", sortOrder: 27 },
  { title: "Tip a creator", icon: "💸", xpReward: 90, coinReward: 1, tier: "free", sortOrder: 28 },
  { title: "Tip 3 different creators", icon: "💸", xpReward: 250, coinReward: 2, tier: "premium", sortOrder: 29 },
];
