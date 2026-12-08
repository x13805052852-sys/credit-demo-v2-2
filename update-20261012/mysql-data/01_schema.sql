CREATE DATABASE IF NOT EXISTS `credit_demo_v12`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `credit_demo_v12`;
CREATE TABLE IF NOT EXISTS `records` (
  `kind` VARCHAR(80) NOT NULL,
  `id` VARCHAR(191) NOT NULL,
  `payload` LONGTEXT NOT NULL,
  PRIMARY KEY (`kind`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
