CREATE TABLE `store_system` (
	`id` integer PRIMARY KEY,
	`url` text NOT NULL,
	`apiKey` text NOT NULL,
	CONSTRAINT "store_system_single_row" CHECK("id" = 1)
);
