CREATE TABLE `voice_service` (
	`id` integer PRIMARY KEY,
	`apiKey` text NOT NULL,
	`voiceId` text,
	`voiceName` text,
	`modelId` text NOT NULL,
	CONSTRAINT "voice_service_single_row" CHECK("id" = 1)
);
--> statement-breakpoint
ALTER TABLE `generations` ADD `voiceAudios` text;