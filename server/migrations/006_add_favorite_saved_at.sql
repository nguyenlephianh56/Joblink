USE `joblink`;

ALTER TABLE `favorites` ADD COLUMN IF NOT EXISTS `saved_at` DATETIME(6) DEFAULT NULL AFTER `job_id`;
