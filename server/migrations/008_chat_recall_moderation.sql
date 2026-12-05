USE `joblink`;

ALTER TABLE `messages`
    ADD COLUMN IF NOT EXISTS `recalled` TINYINT UNSIGNED NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS `violation_number` INT UNSIGNED DEFAULT NULL,
    ADD INDEX IF NOT EXISTS `idx_messages_violation` (`from_id`, `violation_number`);
