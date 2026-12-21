CREATE TABLE `background_tracks` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`fileName` text NOT NULL,
	`durationMs` integer NOT NULL,
	`introMs` integer NOT NULL,
	`createdAt` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `generations` ADD `voiceCommercial` text;