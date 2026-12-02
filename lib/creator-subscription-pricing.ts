export const CREATOR_SUBSCRIPTION_PLANS = [
  {
    id: "monthly",
    label: "Monthly",
    months: 1,
    discount: 0,
  },
  {
    id: "tri_monthly",
    label: "3 months",
    months: 3,
    discount: 15,
  },
  {
    id: "yearly",
    label: "Yearly",
    months: 12,
    discount: 25,
  },
] as const;

export type CreatorSubscriptionPlan = (typeof CREATOR_SUBSCRIPTION_PLANS)[number]["id"];

export function getPlanPrice(basePrice: number, plan: CreatorSubscriptionPlan): {
  monthlyPrice: number;
  totalPrice: number;
  coins: number;
  discountPct: number;
} {
  const planConfig = CREATOR_SUBSCRIPTION_PLANS.find((p) => p.id === plan) ?? CREATOR_SUBSCRIPTION_PLANS[0];
  const discountMultiplier = (100 - planConfig.discount) / 100;
  const totalPrice = Math.round(basePrice * planConfig.months * discountMultiplier);
  const monthlyPrice = Math.round(totalPrice / planConfig.months);
  
  return {
    monthlyPrice,
    totalPrice,
    coins: totalPrice,
    discountPct: planConfig.discount,
  };
}
