-- These table use to track if any tables need to update
-- These table help prevent to update multiple time on the same record
-- Records in these tables will be delete after data updated

CREATE TABLE `alias_sync_queue` (
  `alias_id` bigint unsigned NOT NULL,  -- Reference to the alias needing update
  `needs_update` tinyint(1) NOT NULL DEFAULT 1,  -- 1 = needs update, 0 = already processed

  PRIMARY KEY (`alias_id`),
  KEY `ix_needs_update` (`needs_update`)  -- Helps to quickly find rows needing update
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `deposit_case_sync_queue` (
  `deposit_case_id` bigint unsigned NOT NULL,  -- Reference to the deposit case needing update
  `needs_update` tinyint(1) NOT NULL DEFAULT 1,  -- 1 = needs update, 0 = already processed

  PRIMARY KEY (`deposit_case_id`),
  KEY `ix_needs_update` (`needs_update`)  -- Helps to quickly find rows needing update
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

