USE `joblink`;

ALTER TABLE `users`
    ADD COLUMN IF NOT EXISTS `full_name` VARCHAR(100) DEFAULT NULL AFTER `username`,
    ADD COLUMN IF NOT EXISTS `birth_date` DATE DEFAULT NULL AFTER `full_name`;
