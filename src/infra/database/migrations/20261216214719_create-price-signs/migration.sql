CREATE TABLE `price_signs` (
	`id` integer PRIMARY KEY,
	`content` text NOT NULL,
	`updatedAt` integer NOT NULL,
	CONSTRAINT "price_signs_single_row" CHECK("id" = 1)
);
