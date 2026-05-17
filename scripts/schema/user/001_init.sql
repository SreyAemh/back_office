-- Create database
CREATE DATABASE `back_office_api`;
USE `back_office_api`;


CREATE TABLE `user` (
  `id` varchar(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `image` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `role` varchar(36) NOT NULL,
  `banned` tinyint(1) DEFAULT NULL,
  `ban_reason` text,
  `ban_expires` timestamp NULL DEFAULT NULL,
  `status` enum('active','inactive','resigned') NOT NULL DEFAULT 'active',
  `username` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_email` (`email`),
  UNIQUE KEY `uq_user_username` (`username`) USING BTREE,
  UNIQUE KEY `uq_user_name` (`name`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
