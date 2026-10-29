ALTER TABLE `documents` ADD `sha256` text;--> statement-breakpoint
CREATE UNIQUE INDEX `document_hash_owner_semester` ON `documents` (`owner`,`semester`,`sha256`);--> statement-breakpoint
CREATE UNIQUE INDEX `record_file_owner` ON `records` (`owner`,`file_id`);