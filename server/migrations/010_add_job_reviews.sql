USE `joblink`;

CREATE TABLE IF NOT EXISTS `job_reviews` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `job_id` INT UNSIGNED NOT NULL,
    `author_id` INT UNSIGNED NOT NULL,
    `rating` TINYINT UNSIGNED NOT NULL,
    `comment` VARCHAR(2000) NOT NULL,
    `created` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_job_reviews_author` (`job_id`, `author_id`),
    KEY `idx_job_reviews_job_id` (`job_id`, `id`),
    CONSTRAINT `chk_job_reviews_rating` CHECK (`rating` BETWEEN 1 AND 5),
    CONSTRAINT `fk_job_reviews_job` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_job_reviews_author` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `job_review_reports` (
    `review_id` INT UNSIGNED NOT NULL,
    `reporter_id` INT UNSIGNED NOT NULL,
    `reason` VARCHAR(1000) NOT NULL,
    `created` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `dismissed_at` DATETIME DEFAULT NULL,
    PRIMARY KEY (`review_id`),
    KEY `idx_job_review_reports_pending` (`dismissed_at`, `created`),
    CONSTRAINT `fk_job_review_reports_review` FOREIGN KEY (`review_id`) REFERENCES `job_reviews` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_job_review_reports_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
