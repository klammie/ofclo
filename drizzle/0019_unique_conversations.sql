ALTER TABLE "conversations"
  ADD COLUMN IF NOT EXISTS "last_message_sender_id" text;
--> statement-breakpoint
DELETE FROM "conversations" older
USING "conversations" newer
WHERE older.ctid < newer.ctid
  AND older.participant1_id = newer.participant1_id
  AND older.participant2_id = newer.participant2_id;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "conversations_participants_unique_idx"
  ON "conversations" USING btree ("participant1_id", "participant2_id");