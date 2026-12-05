USE `joblink`;

ALTER TABLE `applications`
    ADD COLUMN IF NOT EXISTS `review_status` ENUM('submitted','reviewing','interview','rejected') NOT NULL DEFAULT 'submitted' AFTER `files`,
    ADD COLUMN IF NOT EXISTS `interview_at` DATETIME DEFAULT NULL AFTER `review_status`,
    ADD COLUMN IF NOT EXISTS `interview_format` VARCHAR(100) DEFAULT NULL AFTER `interview_at`;

CREATE TABLE IF NOT EXISTS `profile_documents` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `category` ENUM('language','degree','professional','portfolio','reference') NOT NULL,
    `name` VARCHAR(180) NOT NULL,
    `stored` VARCHAR(40) DEFAULT NULL,
    `mime` VARCHAR(50) DEFAULT NULL,
    `url` VARCHAR(2048) DEFAULT NULL,
    `size` INT UNSIGNED DEFAULT NULL,
    `created` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_profile_documents_user` (`user_id`),
    CONSTRAINT `fk_profile_documents_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
