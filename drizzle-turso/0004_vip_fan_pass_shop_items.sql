INSERT INTO `shop_items` (
  `id`, `name`, `description`, `icon`, `type`, `category`, `rarity`,
  `coin_price`, `real_price_cents`, `is_coins_only`, `is_real_money_only`,
  `is_featured`, `is_limited_time`, `is_active`, `sort_order`
) VALUES
  (
    'vip_pass_monthly', '1 Month VIP Fan Pass',
    'Claim VIP-only rewards, earn 2× XP on tasks, and enjoy exclusive fan perks for 30 days.',
    '💎', 'vip_pass', 'vip', 'rare', 1499, NULL, 1, 0, 1, 0, 1, 0
  ),
  (
    'vip_pass_3_months', '3 Months VIP Fan Pass',
    'Stay in the spotlight with three months of VIP-only rewards, 2× task XP, and exclusive fan perks.',
    '💎', 'vip_pass', 'vip', 'epic', 3897, NULL, 1, 0, 0, 0, 1, 1
  ),
  (
    'vip_pass_yearly', '1 Year VIP Fan Pass',
    'Make it a full year of VIP-only rewards, 2× task XP, and all-access fan perks.',
    '💎', 'vip_pass', 'vip', 'legendary', 11988, NULL, 1, 0, 0, 0, 1, 2
  )
ON CONFLICT(`id`) DO UPDATE SET
  `name` = excluded.`name`,
  `description` = excluded.`description`,
  `icon` = excluded.`icon`,
  `type` = excluded.`type`,
  `category` = excluded.`category`,
  `rarity` = excluded.`rarity`,
  `coin_price` = excluded.`coin_price`,
  `real_price_cents` = excluded.`real_price_cents`,
  `is_coins_only` = excluded.`is_coins_only`,
  `is_real_money_only` = excluded.`is_real_money_only`,
  `is_featured` = excluded.`is_featured`,
  `is_limited_time` = excluded.`is_limited_time`,
  `is_active` = excluded.`is_active`,
  `sort_order` = excluded.`sort_order`;
