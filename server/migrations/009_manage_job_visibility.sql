USE `joblink`;

ALTER TABLE `jobs`
    MODIFY COLUMN `status` ENUM('pending', 'approved', 'rejected', 'hidden') NOT NULL DEFAULT 'pending';

CREATE TABLE IF NOT EXISTS `system_messages` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `recipient_id` INT UNSIGNED NOT NULL,
    `job_id` INT UNSIGNED DEFAULT NULL,
    `job_title` VARCHAR(255) NOT NULL,
    `reason` VARCHAR(1000) NOT NULL,
    `created` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `read_at` DATETIME DEFAULT NULL,
    PRIMARY KEY (`id`),
    KEY `idx_system_messages_recipient` (`recipient_id`, `read_at`),
    KEY `idx_system_messages_job` (`job_id`, `id`),
    CONSTRAINT `fk_system_messages_recipient` FOREIGN KEY (`recipient_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_system_messages_job` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
