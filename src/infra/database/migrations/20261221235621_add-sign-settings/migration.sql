CREATE TABLE `sign_settings` (
	`id` integer PRIMARY KEY,
	`content` text NOT NULL,
	`updatedAt` integer NOT NULL,
	CONSTRAINT "sign_settings_single_row" CHECK("id" = 1)
);
