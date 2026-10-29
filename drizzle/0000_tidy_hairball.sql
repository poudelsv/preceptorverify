CREATE TABLE `documents` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`semester` text NOT NULL,
	`folder` text,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`size` integer NOT NULL,
	`object_key` text NOT NULL,
	`pages_json` text DEFAULT '[]' NOT NULL,
	`extraction` text DEFAULT 'Pending' NOT NULL,
	`created` integer NOT NULL,
	`deleted` integer
);
--> statement-breakpoint
CREATE INDEX `document_owner_semester` ON `documents` (`owner`,`semester`);--> statement-breakpoint
CREATE TABLE `folders` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`semester` text NOT NULL,
	`parent` text,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `folder_owner_semester` ON `folders` (`owner`,`semester`);--> statement-breakpoint
CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`record` text NOT NULL,
	`body` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `note_owner_record` ON `notes` (`owner`,`record`);--> statement-breakpoint
CREATE TABLE `records` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`semester` text NOT NULL,
	`data_json` text NOT NULL,
	`review` text DEFAULT 'Needs review' NOT NULL,
	`file_id` text,
	`evidence_json` text DEFAULT '{}' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`updated` integer NOT NULL,
	`deleted` integer
);
--> statement-breakpoint
CREATE INDEX `record_owner_semester` ON `records` (`owner`,`semester`);--> statement-breakpoint
CREATE TABLE `semesters` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`columns_json` text NOT NULL,
	`archived` integer DEFAULT 0 NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `semester_owner` ON `semesters` (`owner`);