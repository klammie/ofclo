ALTER TABLE `creators` ADD `rarity` text DEFAULT 'common' NOT NULL;
--> statement-breakpoint
UPDATE `creators`
SET `rarity` = CASE
  WHEN `subscriber_count` >= 10000 THEN 'legendary'
  WHEN `subscriber_count` >= 1000 THEN 'epic'
  WHEN `subscriber_count` >= 100 THEN 'rare'
  ELSE 'common'
END;