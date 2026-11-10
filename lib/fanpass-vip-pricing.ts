export const FAN_PASS_VIP_PLANS = [
  {
    id: "monthly",
    label: "Monthly",
    months: 1,
    monthlyPriceCents: 1499,
    totalPriceCents: 1499,
    coins: 1499,
  },
  {
    id: "tri_monthly",
    label: "3 months",
    months: 3,
    monthlyPriceCents: 1299,
    totalPriceCents: 3897,
    coins: 3897,
  },
  {
    id: "yearly",
    label: "Yearly",
    months: 12,
    monthlyPriceCents: 999,
    totalPriceCents: 11988,
    coins: 11988,
  },
] as const;

export type FanPassVipPlan = (typeof FAN_PASS_VIP_PLANS)[number]["id"];
