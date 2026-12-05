CREATE TABLE `notice` (
	`id` integer PRIMARY KEY,
	`content` text NOT NULL,
	`updatedAt` integer NOT NULL,
	CONSTRAINT "notice_single_row" CHECK("id" = 1)
);
