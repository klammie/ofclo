ALTER TABLE `ppv_purchases` ADD `gift_item_id` text;
--> statement-breakpoint
ALTER TABLE `ppv_purchases` ADD `gift_name` text;
--> statement-breakpoint
ALTER TABLE `ppv_purchases` ADD `gift_icon` text;
--> statement-breakpoint
ALTER TABLE `ppv_purchases` ADD `gift_rarity` text;
--> statement-breakpoint
CREATE UNIQUE INDEX `ppv_purchases_message_user_unique`
ON `ppv_purchases` (`message_id`, `user_id`);
