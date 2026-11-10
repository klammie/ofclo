CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `agencies` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`logo_url` text,
	`description` text,
	`website_url` text,
	`total_creators` integer DEFAULT 0 NOT NULL,
	`total_revenue` numeric(12, 2) DEFAULT '0.00' NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `agencies_user_id_unique` ON `agencies` (`user_id`);--> statement-breakpoint
CREATE INDEX `agencies_user_idx` ON `agencies` (`user_id`);--> statement-breakpoint
CREATE TABLE `agency_creators` (
	`id` text PRIMARY KEY NOT NULL,
	`agency_id` text NOT NULL,
	`creator_id` text NOT NULL,
	`added_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`permissions` text DEFAULT 'full' NOT NULL,
	FOREIGN KEY (`agency_id`) REFERENCES `agencies`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `agency_creators_agency_idx` ON `agency_creators` (`agency_id`);--> statement-breakpoint
CREATE INDEX `agency_creators_creator_idx` ON `agency_creators` (`creator_id`);--> statement-breakpoint
CREATE INDEX `agency_creators_unique_idx` ON `agency_creators` (`agency_id`,`creator_id`);--> statement-breakpoint
CREATE TABLE `ai_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`creator_user_id` text NOT NULL,
	`mode` text DEFAULT 'manual' NOT NULL,
	`ppv_offered_at` integer,
	`ppv_offer_count` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`creator_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ai_settings_creator_idx` ON `ai_settings` (`creator_user_id`);--> statement-breakpoint
CREATE TABLE `auto_message_queue` (
	`id` text PRIMARY KEY NOT NULL,
	`auto_message_id` text NOT NULL,
	`user_id` text NOT NULL,
	`scheduled_for` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`sent_at` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`auto_message_id`) REFERENCES `auto_messages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `auto_message_queue_scheduled_idx` ON `auto_message_queue` (`scheduled_for`);--> statement-breakpoint
CREATE INDEX `auto_message_queue_status_idx` ON `auto_message_queue` (`status`);--> statement-breakpoint
CREATE TABLE `auto_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`creator_id` text NOT NULL,
	`trigger_type` text NOT NULL,
	`tier` text,
	`message_text` text NOT NULL,
	`media_url` text,
	`media_type` text,
	`delay_minutes` integer DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`sent_count` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `auto_messages_creator_idx` ON `auto_messages` (`creator_id`);--> statement-breakpoint
CREATE INDEX `auto_messages_trigger_idx` ON `auto_messages` (`trigger_type`);--> statement-breakpoint
CREATE TABLE `bookmarks` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`post_id` text NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `bookmarks_user_idx` ON `bookmarks` (`user_id`);--> statement-breakpoint
CREATE INDEX `bookmarks_post_idx` ON `bookmarks` (`post_id`);--> statement-breakpoint
CREATE INDEX `bookmarks_unique_idx` ON `bookmarks` (`user_id`,`post_id`);--> statement-breakpoint
CREATE TABLE `campaign_donations` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`user_id` text NOT NULL,
	`amount` numeric(10, 2) NOT NULL,
	`message` text,
	`is_anonymous` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `campaign_donations_campaign_idx` ON `campaign_donations` (`campaign_id`);--> statement-breakpoint
CREATE INDEX `campaign_donations_user_idx` ON `campaign_donations` (`user_id`);--> statement-breakpoint
CREATE INDEX `campaign_donations_created_idx` ON `campaign_donations` (`created_at`);--> statement-breakpoint
CREATE TABLE `campaign_pledges` (
	`id` text PRIMARY KEY NOT NULL,
	`campaign_id` text NOT NULL,
	`user_id` text NOT NULL,
	`amount` numeric(10, 2) NOT NULL,
	`message` text,
	`is_anonymous` integer DEFAULT false NOT NULL,
	`payment_status` text DEFAULT 'completed' NOT NULL,
	`payment_ref` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `pledges_campaign_idx` ON `campaign_pledges` (`campaign_id`);--> statement-breakpoint
CREATE INDEX `pledges_user_idx` ON `campaign_pledges` (`user_id`);--> statement-breakpoint
CREATE TABLE `campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`creator_id` text NOT NULL,
	`created_by_user_id` text NOT NULL,
	`created_by_role` text DEFAULT 'creator' NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`cover_image_url` text,
	`goal_amount` numeric(10, 2) NOT NULL,
	`raised_amount` numeric(10, 2) DEFAULT '0' NOT NULL,
	`pledger_count` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`deadline` integer NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `campaigns_creator_idx` ON `campaigns` (`creator_id`);--> statement-breakpoint
CREATE INDEX `campaigns_status_idx` ON `campaigns` (`status`);--> statement-breakpoint
CREATE INDEX `campaigns_deadline_idx` ON `campaigns` (`deadline`);--> statement-breakpoint
CREATE TABLE `coin_packages` (
	`id` text PRIMARY KEY NOT NULL,
	`coins` integer NOT NULL,
	`price_cents` integer NOT NULL,
	`bonus_coins` integer DEFAULT 0 NOT NULL,
	`is_best_value` integer DEFAULT false NOT NULL,
	`is_most_popular` integer DEFAULT false NOT NULL,
	`crypto_enabled` integer DEFAULT true NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `comments` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`user_id` text NOT NULL,
	`content` text NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `comments_created_idx` ON `comments` (`created_at`);--> statement-breakpoint
CREATE TABLE `conversations` (
	`id` text PRIMARY KEY NOT NULL,
	`participant1_id` text NOT NULL,
	`participant2_id` text NOT NULL,
	`last_message_id` text,
	`last_message_content` text,
	`last_message_at` integer,
	`last_message_sender_id` text,
	`unread_count_user1` integer DEFAULT 0 NOT NULL,
	`unread_count_user2` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`participant1_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`participant2_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `conv_participants_idx` ON `conversations` (`participant1_id`,`participant2_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `conversations_participants_unique_idx` ON `conversations` (`participant1_id`,`participant2_id`);--> statement-breakpoint
CREATE TABLE `creator_applications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`current_step` integer DEFAULT 1 NOT NULL,
	`legal_first_name` text DEFAULT '' NOT NULL,
	`legal_last_name` text DEFAULT '' NOT NULL,
	`date_of_birth` text DEFAULT '' NOT NULL,
	`country` text DEFAULT '' NOT NULL,
	`city` text DEFAULT '' NOT NULL,
	`address` text DEFAULT '' NOT NULL,
	`postal_code` text DEFAULT '' NOT NULL,
	`document_type` text,
	`document_number` text DEFAULT '' NOT NULL,
	`document_expiry` text DEFAULT '' NOT NULL,
	`document_front_url` text,
	`document_back_url` text,
	`selfie_with_id_url` text,
	`selfie_url` text,
	`display_name` text DEFAULT '' NOT NULL,
	`username` text DEFAULT '' NOT NULL,
	`bio` text DEFAULT '' NOT NULL,
	`categories` text DEFAULT '[]' NOT NULL,
	`social_links` text DEFAULT '{}' NOT NULL,
	`subscription_price` integer DEFAULT 499 NOT NULL,
	`has_previous_experience` integer DEFAULT false NOT NULL,
	`previous_platforms` text DEFAULT '' NOT NULL,
	`content_description` text DEFAULT '' NOT NULL,
	`payout_method` text DEFAULT 'bank' NOT NULL,
	`bank_account_name` text,
	`bank_account_number` text,
	`bank_routing_number` text,
	`bank_name` text,
	`bank_country` text,
	`crypto_wallet_address` text,
	`crypto_currency` text,
	`tax_country` text DEFAULT '' NOT NULL,
	`tax_id` text DEFAULT '' NOT NULL,
	`is_business_account` integer DEFAULT false NOT NULL,
	`business_name` text,
	`agreed_to_terms` integer DEFAULT false NOT NULL,
	`agreed_to_content_policy` integer DEFAULT false NOT NULL,
	`agreed_to_age18` integer DEFAULT false NOT NULL,
	`agreed_to_tax_obligations` integer DEFAULT false NOT NULL,
	`agreed_to_privacy_policy` integer DEFAULT false NOT NULL,
	`signature` text DEFAULT '' NOT NULL,
	`submitted_at` integer,
	`reviewed_at` integer,
	`rejection_reason` text,
	`reviewed_by` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `creator_applications_user_id_unique` ON `creator_applications` (`user_id`);--> statement-breakpoint
CREATE TABLE `creator_goals` (
	`id` text PRIMARY KEY NOT NULL,
	`creator_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`goal_type` text NOT NULL,
	`target_value` integer NOT NULL,
	`current_value` integer DEFAULT 0 NOT NULL,
	`deadline` text,
	`is_completed` integer DEFAULT false NOT NULL,
	`completed_at` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `creator_goals_creator_idx` ON `creator_goals` (`creator_id`);--> statement-breakpoint
CREATE TABLE `creator_wallets` (
	`id` text PRIMARY KEY NOT NULL,
	`creator_id` text NOT NULL,
	`currency` text NOT NULL,
	`network` text NOT NULL,
	`address` text NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `wallets_creator_idx` ON `creator_wallets` (`creator_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `wallets_unique_default_idx` ON `creator_wallets` (`creator_id`,`currency`);--> statement-breakpoint
CREATE TABLE `creators` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`agency_id` text,
	`bio` text,
	`cover_image_url` text,
	`standard_price` integer DEFAULT 999 NOT NULL,
	`vip_price` numeric(10, 2) DEFAULT '24.99' NOT NULL,
	`is_verified` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`total_earnings` numeric(12, 2) DEFAULT '0.00' NOT NULL,
	`pending_payout` numeric(12, 2) DEFAULT '0.00' NOT NULL,
	`subscriber_count` integer DEFAULT 0 NOT NULL,
	`post_count` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`agency_id`) REFERENCES `agencies`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `creators_user_id_idx` ON `creators` (`user_id`);--> statement-breakpoint
CREATE INDEX `creators_agency_id_idx` ON `creators` (`agency_id`);--> statement-breakpoint
CREATE INDEX `creators_status_idx` ON `creators` (`status`);--> statement-breakpoint
CREATE TABLE `crypto_invoices` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`transaction_id` text NOT NULL,
	`crypto_currency` text NOT NULL,
	`crypto_amount` text NOT NULL,
	`wallet_address` text NOT NULL,
	`usd_amount_cents` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`expires_at` integer NOT NULL,
	`confirmed_at` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fan_pass_seasons` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`start_date` integer NOT NULL,
	`end_date` integer NOT NULL,
	`vip_price_cents` integer DEFAULT 999 NOT NULL,
	`vip_price_coins` integer DEFAULT 5000 NOT NULL,
	`max_level` integer DEFAULT 100 NOT NULL,
	`xp_per_level` integer DEFAULT 200 NOT NULL,
	`creator_id` text,
	`agency_id` text,
	`total_participants` integer DEFAULT 0 NOT NULL,
	`total_vip_subscribers` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`featured_creator_id` text,
	`featured_creator_name` text
);
--> statement-breakpoint
CREATE TABLE `fan_pass_vip_members` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`season_id` integer NOT NULL,
	`purchased_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`expires_at` integer,
	`payment_ref` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fanpass_vip_user_season_idx` ON `fan_pass_vip_members` (`user_id`,`season_id`);--> statement-breakpoint
CREATE TABLE `featured_creator_reward_media` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`season_id` integer NOT NULL,
	`reward_id` integer NOT NULL,
	`post_id` text NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `featured_media_user_reward_idx` ON `featured_creator_reward_media` (`user_id`,`reward_id`);--> statement-breakpoint
CREATE TABLE `likes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`post_id` text NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `likes_user_post_unique` ON `likes` (`user_id`,`post_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `likes_post_idx` ON `likes` (`post_id`);--> statement-breakpoint
CREATE TABLE `login_bonus_day_config` (
	`id` integer PRIMARY KEY NOT NULL,
	`season_id` integer NOT NULL,
	`day_slot` integer NOT NULL,
	`label` text NOT NULL,
	`icon` text NOT NULL,
	`reward_type` text DEFAULT 'xp' NOT NULL,
	`reward_amount` integer DEFAULT 25 NOT NULL,
	`reward_label` text NOT NULL,
	`is_special_day` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `login_claim_log` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`season_id` integer NOT NULL,
	`day_slot` integer NOT NULL,
	`reward_type` text NOT NULL,
	`reward_amount` integer NOT NULL,
	`streak_at_claim` integer NOT NULL,
	`is_vip` integer DEFAULT false NOT NULL,
	`bonus_multiplier` integer DEFAULT 1 NOT NULL,
	`claimed_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `login_streak_milestone` (
	`id` integer PRIMARY KEY NOT NULL,
	`season_id` integer NOT NULL,
	`streak_days` integer NOT NULL,
	`title` text NOT NULL,
	`icon` text NOT NULL,
	`reward_type` text NOT NULL,
	`reward_amount` integer DEFAULT 0 NOT NULL,
	`reward_label` text NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `maxelpay_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`order_id` text NOT NULL,
	`user_id` text NOT NULL,
	`purpose` text NOT NULL,
	`linked_tx_id` text,
	`linked_sub_id` text,
	`amount_cents` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`metadata` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `maxelpay_sessions_session_id_unique` ON `maxelpay_sessions` (`session_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `maxelpay_sessions_order_id_unique` ON `maxelpay_sessions` (`order_id`);--> statement-breakpoint
CREATE INDEX `maxelpay_sessions_user_id_idx` ON `maxelpay_sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `maxelpay_sessions_status_idx` ON `maxelpay_sessions` (`status`);--> statement-breakpoint
CREATE TABLE `media_uploads` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`blob_name` text NOT NULL,
	`container` text NOT NULL,
	`url` text NOT NULL,
	`content_type` text NOT NULL,
	`size` integer NOT NULL,
	`width` integer,
	`height` integer,
	`is_deleted` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `media_user_idx` ON `media_uploads` (`user_id`);--> statement-breakpoint
CREATE INDEX `media_container_idx` ON `media_uploads` (`container`);--> statement-breakpoint
CREATE TABLE `messages` (
	`id` text PRIMARY KEY NOT NULL,
	`from_user_id` text NOT NULL,
	`to_user_id` text NOT NULL,
	`content` text,
	`media_type` text,
	`media_url` text,
	`thumbnail_url` text,
	`is_ppv` integer DEFAULT false NOT NULL,
	`ppv_price` numeric(10, 2),
	`is_read` integer DEFAULT false NOT NULL,
	`read_at` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`from_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`to_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `messages_from_user_idx` ON `messages` (`from_user_id`);--> statement-breakpoint
CREATE INDEX `messages_to_user_idx` ON `messages` (`to_user_id`);--> statement-breakpoint
CREATE INDEX `messages_created_idx` ON `messages` (`created_at`);--> statement-breakpoint
CREATE TABLE `milestone_claim_log` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`milestone_id` integer NOT NULL,
	`season_id` integer NOT NULL,
	`claimed_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_milestone_idx` ON `milestone_claim_log` (`user_id`,`milestone_id`);--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`priority` text DEFAULT 'medium' NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`icon` text DEFAULT '🔔' NOT NULL,
	`image_url` text,
	`action_url` text,
	`is_read` integer DEFAULT false NOT NULL,
	`actor_id` text,
	`actor_name` text,
	`actor_avatar` text,
	`entity_id` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`read_at` integer
);
--> statement-breakpoint
CREATE INDEX `notif_user_id_idx` ON `notifications` (`user_id`);--> statement-breakpoint
CREATE INDEX `notif_created_idx` ON `notifications` (`created_at`);--> statement-breakpoint
CREATE INDEX `notif_unread_idx` ON `notifications` (`user_id`,`is_read`);--> statement-breakpoint
CREATE TABLE `pass_reward_track` (
	`id` integer PRIMARY KEY NOT NULL,
	`season_id` integer NOT NULL,
	`level` integer NOT NULL,
	`tier` text NOT NULL,
	`icon` text NOT NULL,
	`label` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`reward_type` text NOT NULL,
	`reward_amount` integer DEFAULT 1 NOT NULL,
	`is_vip_only` integer DEFAULT false NOT NULL,
	`rarity` text DEFAULT 'common' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`reward_meta` text,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `season_level_tier_idx` ON `pass_reward_track` (`season_id`,`level`,`tier`);--> statement-breakpoint
CREATE TABLE `payouts` (
	`id` text PRIMARY KEY NOT NULL,
	`creator_id` text NOT NULL,
	`gross_amount` numeric(12, 2) NOT NULL,
	`platform_fee` numeric(12, 2) NOT NULL,
	`net_amount` numeric(12, 2) NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`crypto_currency` text DEFAULT 'USDT' NOT NULL,
	`destination_address` text NOT NULL,
	`maxelpay_transfer_id` text,
	`processed_at` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `payouts_creator_id_idx` ON `payouts` (`creator_id`);--> statement-breakpoint
CREATE INDEX `payouts_status_idx` ON `payouts` (`status`);--> statement-breakpoint
CREATE TABLE `post_gifts` (
	`id` integer PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`sender_id` text NOT NULL,
	`recipient_id` text NOT NULL,
	`item_id` text NOT NULL,
	`icon` text NOT NULL,
	`name` text NOT NULL,
	`rarity` text DEFAULT 'common' NOT NULL,
	`sent_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `post_gifts_post_id_idx` ON `post_gifts` (`post_id`);--> statement-breakpoint
CREATE INDEX `post_gifts_sender_idx` ON `post_gifts` (`sender_id`);--> statement-breakpoint
CREATE TABLE `post_media` (
	`id` integer PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`media_type` text NOT NULL,
	`media_url` text NOT NULL,
	`thumbnail_url` text,
	`duration` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `posts` (
	`id` text PRIMARY KEY NOT NULL,
	`creator_id` text NOT NULL,
	`title` text,
	`description` text,
	`media_type` text NOT NULL,
	`media_url` text NOT NULL,
	`thumbnail_url` text,
	`duration` integer,
	`media_count` integer DEFAULT 1 NOT NULL,
	`is_locked` integer DEFAULT false NOT NULL,
	`ppv_price` numeric(10, 2),
	`status` text DEFAULT 'published' NOT NULL,
	`scheduled_for` integer,
	`published_at` integer,
	`view_count` integer DEFAULT 0 NOT NULL,
	`like_count` integer DEFAULT 0 NOT NULL,
	`comment_count` integer DEFAULT 0 NOT NULL,
	`unlock_count` integer DEFAULT 0 NOT NULL,
	`revenue` numeric(10, 2) DEFAULT '0' NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `posts_creator_idx` ON `posts` (`creator_id`);--> statement-breakpoint
CREATE INDEX `posts_created_idx` ON `posts` (`created_at`);--> statement-breakpoint
CREATE INDEX `posts_status_idx` ON `posts` (`status`);--> statement-breakpoint
CREATE INDEX `posts_scheduled_idx` ON `posts` (`scheduled_for`);--> statement-breakpoint
CREATE TABLE `ppv_purchases` (
	`id` text PRIMARY KEY NOT NULL,
	`message_id` text NOT NULL,
	`user_id` text NOT NULL,
	`price_paid` numeric(10, 2) NOT NULL,
	`purchased_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`message_id`) REFERENCES `messages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ppv_purchases_message_idx` ON `ppv_purchases` (`message_id`);--> statement-breakpoint
CREATE INDEX `ppv_purchases_user_idx` ON `ppv_purchases` (`user_id`);--> statement-breakpoint
CREATE TABLE `ppv_unlocks` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`post_id` text NOT NULL,
	`amount_paid` numeric(10, 2) NOT NULL,
	`maxelpay_order_id` text NOT NULL,
	`crypto_currency` text,
	`payment_status` text DEFAULT 'initiated' NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ppv_user_post_idx` ON `ppv_unlocks` (`user_id`,`post_id`);--> statement-breakpoint
CREATE INDEX `ppv_order_id_idx` ON `ppv_unlocks` (`maxelpay_order_id`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`avatar_url` text,
	`cover_url` text,
	`bio` text,
	`location` text,
	`website` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_username_unique` ON `profiles` (`username`);--> statement-breakpoint
CREATE UNIQUE INDEX `profiles_username_idx` ON `profiles` (`username`);--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`reported_by_user_id` text NOT NULL,
	`reported_creator_id` text,
	`reported_post_id` text,
	`type` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`resolved_by_admin_id` text,
	`resolved_at` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`reported_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reported_creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reported_post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`resolved_by_admin_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `reports_status_idx` ON `reports` (`status`);--> statement-breakpoint
CREATE INDEX `reports_created_at_idx` ON `reports` (`created_at`);--> statement-breakpoint
CREATE TABLE `reward_claims` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`season_id` integer NOT NULL,
	`reward_id` integer NOT NULL,
	`claimed_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reward_claims_unique` ON `reward_claims` (`user_id`,`reward_id`);--> statement-breakpoint
CREATE TABLE `scheduled_posts` (
	`id` text PRIMARY KEY NOT NULL,
	`creator_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`media_type` text NOT NULL,
	`media_url` text,
	`thumbnail_url` text,
	`is_locked` integer DEFAULT false NOT NULL,
	`ppv_price` numeric(10, 2),
	`scheduled_for` integer NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`published_post_id` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`published_post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `scheduled_posts_creator_idx` ON `scheduled_posts` (`creator_id`);--> statement-breakpoint
CREATE INDEX `scheduled_posts_scheduled_idx` ON `scheduled_posts` (`scheduled_for`);--> statement-breakpoint
CREATE INDEX `scheduled_posts_status_idx` ON `scheduled_posts` (`status`);--> statement-breakpoint
CREATE TABLE `season_tasks` (
	`id` integer PRIMARY KEY NOT NULL,
	`season_id` integer NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`icon` text DEFAULT '⭐' NOT NULL,
	`xp_reward` integer DEFAULT 50 NOT NULL,
	`coin_reward` integer DEFAULT 0 NOT NULL,
	`tier` text DEFAULT 'free' NOT NULL,
	`type` text DEFAULT 'weekly' NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `season_tasks_season_idx` ON `season_tasks` (`season_id`);--> statement-breakpoint
CREATE INDEX `season_tasks_tier_idx` ON `season_tasks` (`tier`);--> statement-breakpoint
CREATE TABLE `season_xp_reset_log` (
	`id` integer PRIMARY KEY NOT NULL,
	`season_id` integer NOT NULL,
	`affected_users` integer DEFAULT 0 NOT NULL,
	`reset_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	`impersonated_by` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE TABLE `shop_items` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`icon` text NOT NULL,
	`type` text NOT NULL,
	`category` text NOT NULL,
	`rarity` text DEFAULT 'common' NOT NULL,
	`coin_price` integer DEFAULT 0 NOT NULL,
	`real_price_cents` integer,
	`is_coins_only` integer DEFAULT true NOT NULL,
	`is_real_money_only` integer DEFAULT false NOT NULL,
	`is_featured` integer DEFAULT false NOT NULL,
	`is_limited_time` integer DEFAULT false NOT NULL,
	`expires_at` integer,
	`stock` integer,
	`booster_multiplier` integer,
	`booster_duration_hours` integer,
	`is_active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `shop_purchase_log` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`item_id` text NOT NULL,
	`currency` text NOT NULL,
	`coin_amount` integer,
	`real_amount_cents` integer,
	`coins_after_purchase` integer,
	`purchased_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `status_xp_log` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`amount` integer NOT NULL,
	`source` text NOT NULL,
	`source_ref` text,
	`note` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `status_xp_log_user_id_idx` ON `status_xp_log` (`user_id`);--> statement-breakpoint
CREATE TABLE `subscription_history` (
	`id` text PRIMARY KEY NOT NULL,
	`subscription_id` text NOT NULL,
	`user_id` text NOT NULL,
	`creator_id` text NOT NULL,
	`tier` text NOT NULL,
	`action` text NOT NULL,
	`price` numeric(10, 2),
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`subscription_id`) REFERENCES `subscriptions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `subscription_history_creator_idx` ON `subscription_history` (`creator_id`);--> statement-breakpoint
CREATE INDEX `subscription_history_date_idx` ON `subscription_history` (`created_at`);--> statement-breakpoint
CREATE INDEX `subscription_history_action_idx` ON `subscription_history` (`action`);--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`creator_id` text NOT NULL,
	`tier` text DEFAULT 'standard' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`price_at_subscription` numeric(10, 2) NOT NULL,
	`maxelpay_order_id` text,
	`crypto_currency` text,
	`crypto_network` text,
	`payment_status` text DEFAULT 'initiated' NOT NULL,
	`current_period_start` integer NOT NULL,
	`current_period_end` integer NOT NULL,
	`renewal_order_id` text,
	`cancelled_at` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `subs_user_id_idx` ON `subscriptions` (`user_id`);--> statement-breakpoint
CREATE INDEX `subs_creator_id_idx` ON `subscriptions` (`creator_id`);--> statement-breakpoint
CREATE INDEX `subs_status_idx` ON `subscriptions` (`status`);--> statement-breakpoint
CREATE INDEX `subs_order_id_idx` ON `subscriptions` (`maxelpay_order_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `subs_unique_active_idx` ON `subscriptions` (`user_id`,`creator_id`);--> statement-breakpoint
CREATE TABLE `tips` (
	`id` text PRIMARY KEY NOT NULL,
	`from_user_id` text NOT NULL,
	`to_creator_id` text NOT NULL,
	`post_id` text,
	`message_id` text,
	`amount` numeric(10, 2) NOT NULL,
	`message` text,
	`status` text DEFAULT 'completed' NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`from_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`to_creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`message_id`) REFERENCES `messages`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `tips_from_user_idx` ON `tips` (`from_user_id`);--> statement-breakpoint
CREATE INDEX `tips_to_creator_idx` ON `tips` (`to_creator_id`);--> statement-breakpoint
CREATE INDEX `tips_post_idx` ON `tips` (`post_id`);--> statement-breakpoint
CREATE INDEX `tips_created_idx` ON `tips` (`created_at`);--> statement-breakpoint
CREATE TABLE `top_fan_badges` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`creator_id` text NOT NULL,
	`badge_type` text NOT NULL,
	`earned_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`metadata` text,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`creator_id`) REFERENCES `creators`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `top_fan_badges_user_idx` ON `top_fan_badges` (`user_id`);--> statement-breakpoint
CREATE INDEX `top_fan_badges_creator_idx` ON `top_fan_badges` (`creator_id`);--> statement-breakpoint
CREATE INDEX `top_fan_badges_unique_idx` ON `top_fan_badges` (`user_id`,`creator_id`,`badge_type`);--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`amount` numeric(10, 2) NOT NULL,
	`description` text NOT NULL,
	`maxelpay_ref` text,
	`metadata` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `txns_user_id_idx` ON `transactions` (`user_id`);--> statement-breakpoint
CREATE INDEX `txns_type_idx` ON `transactions` (`type`);--> statement-breakpoint
CREATE INDEX `txns_created_at_idx` ON `transactions` (`created_at`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`password` text,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`onboarding_completed` integer DEFAULT false NOT NULL,
	`role` text DEFAULT 'user',
	`banned` integer DEFAULT false,
	`ban_reason` text,
	`ban_expires` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `user_active_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`device` text DEFAULT 'Unknown' NOT NULL,
	`browser` text DEFAULT 'Unknown' NOT NULL,
	`location` text DEFAULT 'Unknown' NOT NULL,
	`ip_address` text DEFAULT '' NOT NULL,
	`last_active` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`is_current` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user_appearance_settings` (
	`user_id` text PRIMARY KEY NOT NULL,
	`theme` text DEFAULT 'dark' NOT NULL,
	`accent_color` text DEFAULT 'purple' NOT NULL,
	`font_size` text DEFAULT 'medium' NOT NULL,
	`content_layout` text DEFAULT 'grid' NOT NULL,
	`reduce_motion` integer DEFAULT false NOT NULL,
	`compact_mode` integer DEFAULT false NOT NULL,
	`show_explicit_content` integer DEFAULT false NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user_coin_balance` (
	`user_id` text PRIMARY KEY NOT NULL,
	`balance` integer DEFAULT 0 NOT NULL,
	`lifetime_earned` integer DEFAULT 0 NOT NULL,
	`lifetime_spent` integer DEFAULT 0 NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user_inventory` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`item_id` text NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`booster_active_until` integer,
	`purchased_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`is_equipped` integer DEFAULT false,
	`source` text DEFAULT 'purchased',
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer))
);
--> statement-breakpoint
CREATE TABLE `user_login_streak` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`season_id` integer NOT NULL,
	`current_streak` integer DEFAULT 0 NOT NULL,
	`longest_streak` integer DEFAULT 0 NOT NULL,
	`last_claimed_at` integer,
	`current_day_slot` integer DEFAULT 1 NOT NULL,
	`streak_freezes` integer DEFAULT 0 NOT NULL,
	`total_xp_earned` integer DEFAULT 0 NOT NULL,
	`total_coins_earned` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_season_idx` ON `user_login_streak` (`user_id`,`season_id`);--> statement-breakpoint
CREATE TABLE `user_notification_prefs` (
	`user_id` text PRIMARY KEY NOT NULL,
	`in_app_new_subscriber` integer DEFAULT true NOT NULL,
	`in_app_new_message` integer DEFAULT true NOT NULL,
	`in_app_new_tip` integer DEFAULT true NOT NULL,
	`in_app_new_like` integer DEFAULT true NOT NULL,
	`in_app_new_comment` integer DEFAULT true NOT NULL,
	`in_app_new_post` integer DEFAULT true NOT NULL,
	`in_app_fan_pass` integer DEFAULT true NOT NULL,
	`in_app_wallet` integer DEFAULT true NOT NULL,
	`in_app_system` integer DEFAULT true NOT NULL,
	`email_new_subscriber` integer DEFAULT true NOT NULL,
	`email_new_message` integer DEFAULT false NOT NULL,
	`email_new_tip` integer DEFAULT true NOT NULL,
	`email_marketing` integer DEFAULT false NOT NULL,
	`email_weekly_digest` integer DEFAULT true NOT NULL,
	`email_security_alerts` integer DEFAULT true NOT NULL,
	`push_enabled` integer DEFAULT false NOT NULL,
	`push_new_message` integer DEFAULT true NOT NULL,
	`push_new_subscriber` integer DEFAULT true NOT NULL,
	`push_new_tip` integer DEFAULT true NOT NULL,
	`push_fan_pass` integer DEFAULT false NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user_pass_reward_claims` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`reward_id` integer NOT NULL,
	`season_id` integer NOT NULL,
	`claimed_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_reward_idx` ON `user_pass_reward_claims` (`user_id`,`reward_id`);--> statement-breakpoint
CREATE TABLE `user_privacy_settings` (
	`user_id` text PRIMARY KEY NOT NULL,
	`profile_visibility` text DEFAULT 'public' NOT NULL,
	`show_activity_status` integer DEFAULT true NOT NULL,
	`show_subscriptions` integer DEFAULT false NOT NULL,
	`allow_tagging` integer DEFAULT true NOT NULL,
	`message_permission` text DEFAULT 'subscribers' NOT NULL,
	`allow_comments` integer DEFAULT true NOT NULL,
	`show_online_status` integer DEFAULT true NOT NULL,
	`activity_visibility` text DEFAULT 'private' NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user_profile_settings` (
	`user_id` text PRIMARY KEY NOT NULL,
	`display_name` text DEFAULT '' NOT NULL,
	`username` text DEFAULT '' NOT NULL,
	`bio` text DEFAULT '' NOT NULL,
	`location` text DEFAULT '' NOT NULL,
	`website` text DEFAULT '' NOT NULL,
	`avatar_url` text,
	`banner_url` text,
	`date_of_birth` text,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user_quest_progress` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`season_id` integer NOT NULL,
	`task_id` integer NOT NULL,
	`action_type` text NOT NULL,
	`current` integer DEFAULT 0 NOT NULL,
	`target` integer DEFAULT 1 NOT NULL,
	`is_completed` integer DEFAULT false NOT NULL,
	`completed_at` integer,
	`reward_claimed` integer DEFAULT false NOT NULL,
	`reset_key` text NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `quest_progress_user_task_reset_idx` ON `user_quest_progress` (`user_id`,`task_id`,`reset_key`);--> statement-breakpoint
CREATE INDEX `quest_progress_user_season_idx` ON `user_quest_progress` (`user_id`,`season_id`);--> statement-breakpoint
CREATE TABLE `user_season_progress` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`season_id` integer NOT NULL,
	`level` integer DEFAULT 1 NOT NULL,
	`total_xp` integer DEFAULT 0 NOT NULL,
	`is_vip` integer DEFAULT false NOT NULL,
	`login_streak` integer DEFAULT 0 NOT NULL,
	`last_claimed_at` integer,
	`final_xp` integer,
	`final_level` integer,
	`reset_at` integer,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_season_progress_unique` ON `user_season_progress` (`user_id`,`season_id`);--> statement-breakpoint
CREATE INDEX `user_season_progress_season_idx` ON `user_season_progress` (`season_id`);--> statement-breakpoint
CREATE TABLE `user_wallet` (
	`user_id` text PRIMARY KEY NOT NULL,
	`usd_balance` integer DEFAULT 0 NOT NULL,
	`pending_balance` integer DEFAULT 0 NOT NULL,
	`lifetime_deposited` integer DEFAULT 0 NOT NULL,
	`lifetime_spent` integer DEFAULT 0 NOT NULL,
	`lifetime_earned` integer DEFAULT 0 NOT NULL,
	`lifetime_withdrawn` integer DEFAULT 0 NOT NULL,
	`coins_balance` integer DEFAULT 0 NOT NULL,
	`lifetime_coins_earned` integer DEFAULT 0 NOT NULL,
	`lifetime_coins_spent` integer DEFAULT 0 NOT NULL,
	`is_verified` integer DEFAULT false NOT NULL,
	`can_withdraw` integer DEFAULT false NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `user_weekly_tasks` (
	`id` integer PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`season_id` integer NOT NULL,
	`week_start_date` integer NOT NULL,
	`week_end_date` integer NOT NULL,
	`assigned_task_ids` text DEFAULT '[]' NOT NULL,
	`completion_state` text DEFAULT '{}' NOT NULL,
	`streak_progress` integer DEFAULT 0 NOT NULL,
	`streak_completed` integer DEFAULT false NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_weekly_tasks_unique` ON `user_weekly_tasks` (`user_id`,`season_id`,`week_start_date`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)),
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer))
);
--> statement-breakpoint
CREATE TABLE `wallet_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`currency` text NOT NULL,
	`amount_cents` integer DEFAULT 0 NOT NULL,
	`coins_amount` integer DEFAULT 0 NOT NULL,
	`description` text NOT NULL,
	`metadata` text,
	`linked_user_id` text,
	`linked_entity_id` text,
	`external_tx_id` text,
	`created_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast((julianday('now') - 2440587.5)*86400000 as integer)) NOT NULL
);
