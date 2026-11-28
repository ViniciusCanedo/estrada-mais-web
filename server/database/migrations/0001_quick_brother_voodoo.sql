ALTER TABLE `expenses` ADD `client_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `expenses_driver_client_id_unique` ON `expenses` (`driver_id`,`client_id`);--> statement-breakpoint
ALTER TABLE `trips` ADD `client_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `trips_driver_client_id_unique` ON `trips` (`driver_id`,`client_id`);