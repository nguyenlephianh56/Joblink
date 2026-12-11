CREATE DATABASE IF NOT EXISTS `joblink`
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `joblink`;

CREATE TABLE IF NOT EXISTS `users` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `username` VARCHAR(50) NOT NULL,
    `full_name` VARCHAR(100) DEFAULT NULL,
    `birth_date` DATE DEFAULT NULL,
    `email` VARCHAR(254) DEFAULT NULL,
    `phone` VARCHAR(16) DEFAULT NULL,
    `pass` VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    `role` ENUM('candidate', 'recruiter', 'admin') NOT NULL,
    `lang` ENUM('vi', 'en', 'ja', 'ko') NOT NULL DEFAULT 'vi',
    -- API kiểm tra từng phần tử của vector khuôn mặt là số.
    `face` JSON NULL,
    `pubkey` TEXT NULL,
    `cv` VARCHAR(255) DEFAULT NULL,
    `fails` INT UNSIGNED NOT NULL DEFAULT 0,
    `locked_until` DATETIME DEFAULT NULL,
    `locked` TINYINT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_users_username` (`username`),
    CONSTRAINT `chk_users_face_shape` CHECK (
        `face` IS NULL OR (JSON_TYPE(`face`) = 'ARRAY' AND JSON_LENGTH(`face`) = 128)
    ),
    CONSTRAINT `chk_users_locked` CHECK (`locked` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_avatars` (
    `user_id` INT UNSIGNED NOT NULL,
    `image` MEDIUMBLOB NOT NULL,
    `crop` JSON NOT NULL,
    PRIMARY KEY (`user_id`),
    CONSTRAINT `fk_user_avatars_user` FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `jobs` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `recruiter_id` INT UNSIGNED NOT NULL,
    `title` VARCHAR(255) NOT NULL,
    `company` VARCHAR(255) NOT NULL,
    `description` TEXT NOT NULL,
    `cover_image` VARCHAR(100) DEFAULT NULL,
    `is_demo` TINYINT UNSIGNED NOT NULL DEFAULT 0,
    `status` ENUM('pending', 'approved', 'rejected', 'hidden') NOT NULL DEFAULT 'pending',
    `created` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_jobs_status_id` (`status`, `id`),
    KEY `idx_jobs_recruiter_id` (`recruiter_id`),
    CONSTRAINT `fk_jobs_recruiter` FOREIGN KEY (`recruiter_id`)
        REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS `favorites` (
    `user_id` INT UNSIGNED NOT NULL,
    `job_id` INT UNSIGNED NOT NULL,
    `saved_at` DATETIME(6) DEFAULT NULL,
    PRIMARY KEY (`user_id`, `job_id`),
    KEY `idx_favorites_job_id` (`job_id`),
    CONSTRAINT `fk_favorites_user` FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_favorites_job` FOREIGN KEY (`job_id`)
        REFERENCES `jobs` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `applications` (
    `job_id` INT UNSIGNED NOT NULL,
    `user_id` INT UNSIGNED NOT NULL,
    `files` JSON DEFAULT NULL,
    `review_status` ENUM('submitted','reviewing','interview','rejected') NOT NULL DEFAULT 'submitted',
    `interview_at` DATETIME DEFAULT NULL,
    `interview_format` VARCHAR(100) DEFAULT NULL,
    `created` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`job_id`, `user_id`),
    KEY `idx_applications_user_id` (`user_id`),
    CONSTRAINT `fk_applications_job` FOREIGN KEY (`job_id`)
        REFERENCES `jobs` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_applications_user` FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS `messages` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `from_id` INT UNSIGNED NOT NULL,
    `to_id` INT UNSIGNED NOT NULL,
    -- Giữ nguyên văn tin vi phạm để quản trị viên có thể đối chiếu.
    `text` TEXT NOT NULL,
    `ts` BIGINT UNSIGNED NOT NULL,
    `sig` VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    `recalled` TINYINT UNSIGNED NOT NULL DEFAULT 0,
    `violation_number` INT UNSIGNED DEFAULT NULL,
    PRIMARY KEY (`id`),
    KEY `idx_messages_from_to_ts` (`from_id`, `to_id`, `ts`),
    KEY `idx_messages_to_ts` (`to_id`, `ts`),
    KEY `idx_messages_violation` (`from_id`, `violation_number`),
    CONSTRAINT `fk_messages_sender` FOREIGN KEY (`from_id`)
        REFERENCES `users` (`id`) ON DELETE RESTRICT,
    CONSTRAINT `fk_messages_recipient` FOREIGN KEY (`to_id`)
        REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS `login_logs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    -- Lưu cả tên đăng nhập chưa có trong bảng users.
    `username` VARCHAR(255) NOT NULL,
    `method` ENUM('password', 'face') NOT NULL,
    `ok` TINYINT UNSIGNED NOT NULL,
    `ip` VARCHAR(45) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    `created` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_login_logs_created` (`created`),
    CONSTRAINT `chk_login_logs_ok` CHECK (`ok` IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tạo tài khoản quản trị với mật khẩu bcrypt. Import lại giữ nguyên tài khoản.
INSERT INTO `users` (`username`, `pass`, `role`)
VALUES ('admin', '$2y$10$NVcAD1RniKqvJdCzzmAMNu3v8eApXIYsdoUbIt7idPQgmb/VRgDpu', 'admin')
ON DUPLICATE KEY UPDATE `id` = `id`;
