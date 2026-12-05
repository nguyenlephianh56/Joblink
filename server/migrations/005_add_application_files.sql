USE `joblink`;

ALTER TABLE `applications` ADD COLUMN IF NOT EXISTS `files` JSON DEFAULT NULL AFTER `user_id`;
