-- Create database
CREATE DATABASE `back_office_api`;
USE `back_office_api`;

-- ===============================
-- Table: user
-- ===============================
CREATE TABLE `user` (
  `id`          VARCHAR(36) NOT NULL,
  `name`        VARCHAR(255) NOT NULL,
  `email`       VARCHAR(255) NOT NULL,
  `image`       TEXT,
  `role`        VARCHAR(36) NOT NULL,
  `banned`      TINYINT(1),
  `ban_reason`  TEXT,
  `ban_expires` TIMESTAMP,
  `status`      ENUM('active','inactive','resigned') NOT NULL DEFAULT 'active',
  `username`    VARCHAR(255) NOT NULL,
  `password`    VARCHAR(255) NOT NULL,

  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_email` (`email`),
  UNIQUE KEY `uq_user_username` (`username`) USING BTREE,
  UNIQUE KEY `uq_user_name` (`name`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ===============================
-- Table: user_daysoff_periods
-- ===============================
CREATE TABLE `user_daysoff_periods` (
  `period_id`   INT NOT NULL AUTO_INCREMENT,
  `user_id`     VARCHAR(36) NOT NULL,
  `start_date`  DATETIME NOT NULL,
  `end_date`    DATETIME NOT NULL,

  PRIMARY KEY (`period_id`),
  KEY `user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;


-- ===============================================
-- Add Foreign Key for table user_daysoff_periods
-- ===============================================
ALTER TABLE `user_daysoff_periods` 
  ADD CONSTRAINT `user_daysoff_periods_fkey` 
  FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) 
  ON DELETE CASCADE ON UPDATE CASCADE;
