ALTER TABLE `products` RENAME COLUMN `signBrand` TO `brand`;
--> statement-breakpoint
-- The description held the brand too, so it would show twice once the two are joined again. Only a
-- brand at the end is taken out, where joining them gives the same text as before. lower() folds only
-- ASCII, so a brand with an accent in another case stays in the description
UPDATE `products`
SET `description` = trim(substr(`description`, 1, length(`description`) - length(`brand`)))
WHERE trim(coalesce(`brand`, '')) <> ''
  AND length(`description`) > length(`brand`) + 1
  AND lower(substr(`description`, -length(`brand`) - 1)) = ' ' || lower(`brand`);
--> statement-breakpoint
-- A sign text equal to the description follows it from then on
UPDATE `products` SET `signName` = NULL WHERE `signName` = `description`;
