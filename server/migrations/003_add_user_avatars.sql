USE `joblink`;

CREATE TABLE IF NOT EXISTS `user_avatars` (
    `user_id` INT UNSIGNED NOT NULL,
    `image` MEDIUMBLOB NOT NULL,
    `crop` JSON NOT NULL,
    PRIMARY KEY (`user_id`),
    CONSTRAINT `fk_user_avatars_user` FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
