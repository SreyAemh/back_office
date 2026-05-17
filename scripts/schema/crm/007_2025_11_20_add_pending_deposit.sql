-- Create database
CREATE DATABASE `back_office_api`;
USE `back_office_api`;

-- ======================
-- Table: platform_types
-- ======================
CREATE TABLE `platform_types` (
    `type_id`   TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `type_name` VARCHAR(50) NOT NULL,

    UNIQUE KEY `uq_type_name` (`type_name`),
    PRIMARY KEY (`type_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

-- ======================
-- Table: platforms
-- ======================
CREATE TABLE `platforms` (
    `platform_id`   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `type_id`       TINYINT UNSIGNED NOT NULL,
    `platform_name` VARCHAR(255) NOT NULL,

    UNIQUE INDEX `uq_platform_name` (`platform_name`),
    PRIMARY KEY (`platform_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

-- ==========================
-- Table: contact_channels
-- ==========================
CREATE TABLE `contact_channels` (
    `channel_code` VARCHAR(20) NOT NULL,
    `channel_name` VARCHAR(50) NOT NULL,

    UNIQUE KEY `uq_channel_name` (`channel_name`),
    PRIMARY KEY (`channel_code`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

-- ======================
-- Table: vip_status
-- ======================
CREATE TABLE `vip_status` (
    `id`    INT NOT NULL,
    `name`  VARCHAR(36) NOT NULL,

    UNIQUE KEY `uq_vip_status_name` (`name`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

-- ======================
-- Table: contacts
-- ======================
CREATE TABLE `contacts` (
    `contact_id`    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `tel`           VARCHAR(255) NULL,
    `full_name`     VARCHAR(255) NULL,
    `dob`           DATE,
    `contact_type`  ENUM('lead', 'customer') NOT NULL DEFAULT 'lead',
    `register_date` DATETIME,
    `personal_note` TEXT,
    `contact_line`  VARCHAR(255),
    `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `deleted_at`    TIMESTAMP,

    PRIMARY KEY (`contact_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

-- ======================
-- Table: contact_points
-- ======================
CREATE TABLE `contact_points` (
    `point_id`      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `contact_id`    BIGINT UNSIGNED NOT NULL,
    `channel_code`  VARCHAR(20) NOT NULL DEFAULT 'PH',
    `value_raw`     TEXT NOT NULL,
    `value_norm`    VARCHAR(255) NOT NULL,
    `is_primary`    TINYINT(1) NOT NULL DEFAULT 1,
    `verify_at`     DATETIME,
    `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `created_by`    VARCHAR(36),
    `updated_by`    VARCHAR(36),

    KEY `idx_contact_points_1` (`contact_id`, `channel_code`),
    KEY `idx_contact_points_2` (`channel_code`, `value_norm`),
    PRIMARY KEY (`point_id`)
 ) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

-- ======================
-- Table: alias
-- ======================
CREATE TABLE `alias` (
    `alias_id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `contact_id`        BIGINT UNSIGNED NOT NULL,
    `platform_id`       BIGINT UNSIGNED NOT NULL DEFAULT 1,
    `vip_status`        INT NOT NULL,
    `alias`             VARCHAR(50) NOT NULL,
    `alias_status`      ENUM('active', 'inactive', 'banned') NOT NULL DEFAULT 'active',
    `life_cycle`        ENUM('NC', 'TLS', 'CRM') DEFAULT 'NC',
    `register_date`     DATETIME NOT NULL,
    `line`              VARCHAR(100),
    `last_call_at`      DATETIME,
    `last_call_status`  ENUM('no_answer', 'connected_declined', 'call_back', 'call_later', 'wrong_number', 'blocked', 'success'),
    `has_deposited`     TINYINT(1) NOT NULL DEFAULT 0,
    `last_deposit`      DATE,
    `note`              TEXT,
    `freeze_count`      TINYINT,
    `created_at`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY `uq_platform_alias` (`platform_id`, `alias`),
    KEY `idx_alias_contact` (`contact_id`),
    PRIMARY KEY (`alias_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

-- ======================
-- Table: registrations
-- ======================
CREATE TABLE IF NOT EXISTS `registrations` (
    `register_id`   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `alias_id`      BIGINT UNSIGNED NOT NULL,
    `register_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    KEY `idx_alias_id` (`alias_id`),
    PRIMARY KEY (`register_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

-- ======================
-- Table: call_logs
-- ======================
CREATE TABLE `call_logs` (
    `call_id`           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `alias_id`          BIGINT UNSIGNED NOT NULL,
    `point_id`          BIGINT UNSIGNED NOT NULL,
    `user_id`           VARCHAR(36) NOT NULL,
    `call_status`       ENUM('success', 'interested', 'no_interested', 'no_answer', 'connected_declined', 'call_back', 'call_later', 'wrong_number') NOT NULL DEFAULT 'no_answer',
    `call_note`         TEXT,
    `call_start_at`     DATETIME NOT NULL,
    `call_end_at`       DATETIME,
    `next_action_at`    DATETIME,
    `next_action_by`    VARCHAR(36) NULL,
    `updated_at`        DATETIME NULL,
    `updated_by`        VARCHAR(36) NULL,
    `next_action_status` ENUM('complete', 'not_complete') DEFAULT 'not_complete',

    KEY `idx_last_call_logs_alias` (`alias_id`, `call_start_at` DESC),
    PRIMARY KEY (`call_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

-- ======================
-- Table: deposits
-- ======================
CREATE TABLE `deposits` (
    `deposit_id`        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `alias_id`          BIGINT UNSIGNED NOT NULL,
    `user_id`           VARCHAR(36),   -- operator / staff (Better Auth)
    `deposit_case_id`   BIGINT UNSIGNED,
    `amount`            BIGINT UNSIGNED NOT NULL,  -- store VND
    `currency`          CHAR(3) NOT NULL DEFAULT 'VND',
    `transaction_code`  VARCHAR(128), -- provider ref / id
    `status`            ENUM('success','failed') NOT NULL DEFAULT 'success',
    `deposited_at`      DATETIME NOT NULL, -- when user actually deposited
    `created_at`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    -- fast daily queries
    `deposit_date`      DATE AS (DATE(`deposited_at`)) STORED,
  
    -- Indexes:
    UNIQUE KEY `uk_transaction_code` (`transaction_code`),

    -- Per-alias daily rollups (counts/amounts)
    KEY `ix_deposits_alias_date` (`alias_id`, `deposit_date`),

    -- Per-day “top depositors”, group by alias quickly
    KEY `ix_deposits_date_alias` (`deposit_date`, `alias_id`),

    -- Per-alias time-window scans (e.g., last 7d activity)
    KEY `ix_deposits_alias_ts` (`alias_id`, `deposited_at`),

    -- For filtering deposits by deposit_case_id in subqueries
    KEY `idx_deposits_deposit_case_id` (`deposit_case_id`),

    -- For filtering deposits by alias_id
    KEY `idx_deposits_alias_id` (`alias_id`),

    -- For filtering last deposits by alias_id
    KEY `idx_last_deposits_alias_id` (`alias_id`, `deposited_at` DESC),

    PRIMARY KEY (`deposit_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

/* enforce positive amounts (MySQL 8.0 CHECK works) */
ALTER TABLE `deposits`
  ADD CONSTRAINT `chk_deposits_amount_pos` CHECK (`amount` > 0);
  
/* ============== DEPOSIT FOLLOW-UPS =================
   One follow-up "stream" per alias for DEPOSITS.
   We allow many CLOSED/FROZEN rows historically,
   but enforce at most ONE OPEN row per alias.
==================================================== */

-- Cases : deposit_cases / withdraw_cases / Support_cases. Think of cases as FollowUp
-- each person will at most have 3 cases. Concept 

-- ======================
-- Table: deposit_cases
-- ======================
CREATE TABLE `deposit_cases` (
  `id`               BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT, -- /auto 
  `alias_id`         BIGINT UNSIGNED NOT NULL, -- /username 
  status             ENUM('open','closed','frozen') NOT NULL DEFAULT 'open', -- open means we actively monitoring, 
  -- frozen means we temporarilly not monitoring,
  -- closed means we don't follow that alias anymore (stopped monitoring completely)  

  -- updated by app logic whenever a new deposit for this alias arrives
  `last_deposit_at`  DATETIME,
  `deposit_count`    INT DEFAULT 0, 

  -- Life cycle
  `life_cycle`       VARCHAR(30) DEFAULT "TLS", -- TLS, CRM 

  `created_at`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                     ON UPDATE CURRENT_TIMESTAMP,

  -- rotation window slides 7 days from the freshest signal 
  -- last_deposit_at will be null for new alias, that needs follow up that has not made any deposit, so that's why we use updated_at 
  `due_switch_at`    DATETIME GENERATED ALWAYS AS (GREATEST(updated_at, IFNULL(last_deposit_at, updated_at))+ INTERVAL 7 DAY ) STORED,   
  `number_of_switch` TINYINT DEFAULT 0,   
  
   -- CURDATE >= due_switch_at 

  -- Check when: Daily
  -- Check what: Every Alias that are active (Alias.status = active) AND has_deposit TRUE FALSE
  -- Registered customers that has not deposit TO Register customers who has deposit by using Priority

  -- Global rotation
  -- WHERE status='open' AND due_switch_at <= NOW() ORDER BY due_switch_at 

  -- assignment (Better Auth)
  `current_user_id`  VARCHAR(36),
  `priority`         TINYINT UNSIGNED NOT NULL DEFAULT 2, -- 1=low,2=normal,3=high
  `description`      TEXT,
  
  -- Frozen after 21 days 
  `frozen_at`        DATETIME, 
  `frozen_count`     TINYINT DEFAULT 0, -- number of times this case has been frozen. Possibily to move the alias with deposit_case.frozen_count > 3 to inactive

  -- Short assignee history 
  `history_note`     TEXT, -- add only. Format: [Current] + "," + new Assignee name. ie Katie, Bita, Tiger  

  -- Notes
  `case_note`        TEXT,

  /* Enforce: at most ONE OPEN row per alias
     Trick: generated column is NULL unless status='open';
     UNIQUE allows many NULLs but only one real value. */
  `open_alias_id`    BIGINT UNSIGNED,
    -- can't add generate here because I can't add constraint for alias so I use trigger instead
    -- GENERATED ALWAYS AS (CASE WHEN status='open' THEN `alias_id` END) STORED,
  UNIQUE KEY `uq_dep_cases_one_open` (`open_alias_id`),

  -- performance keys 
  -- Rotation helpers 
  KEY `ix_dep_cases_rotation`         (`status`, `due_switch_at`),
  KEY `ix_dep_cases_user_status`      (`current_user_id`, `status`),
  KEY `ix_dep_cases_user_rotation`    (`current_user_id`, `due_switch_at`),

  -- alias helpers 
  KEY `ix_dep_cases_alias_updated`    (`alias_id`, `updated_at`),
  KEY `ix_dep_cases_alias_lastdep`    (`alias_id`, `last_deposit_at`),

  -- case status helpers 
  KEY `ix_dep_cases_status_lastdep`   (`status`, `last_deposit_at`),
  KEY `ix_dep_cases_status_frozenat`  (`status`, `frozen_at`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;


/* ===== Mapping: which deposits were handled in this follow-up ===== */
CREATE TABLE `deposit_case_deposits_log` (
  `deposit_case_id`     BIGINT UNSIGNED NOT NULL,
  `deposit_id`          BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (`deposit_case_id`, `deposit_id`),

  KEY `ix_dcd_deposit` (`deposit_id`) -- or   KEY ix_dcd_deposit (case_id)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;


/* ====== Assignment history, scoped to deposit_cases ====== */ -- OPTIONAL 
CREATE TABLE `deposit_case_assignments` (
  `case_assignment_id` BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  `case_id`            BIGINT UNSIGNED NOT NULL,
  `user_id`            VARCHAR(36) NOT NULL,  -- Better Auth user id
  `assigned_at`        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `unassigned_at`      DATETIME,

  KEY `ix_dca_case_time` (`case_id`, `assigned_at`),
  KEY `ix_dca_user_time` (`user_id`, `assigned_at`),

  /* Ensure only one active assignee per case */
  `active_case_id` BIGINT UNSIGNED,
    -- can't add generate here because can't add constraint for case then I use trigger instead
    -- GENERATED ALWAYS AS (CASE WHEN unassigned_at IS NULL THEN `case_id` END) STORED,
  UNIQUE KEY `uq_dca_one_active` (`active_case_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

-- ==========================
-- Table: pending_deposits
-- ==========================
CREATE TABLE `pending_deposits` (
    `deposit_id`        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `alias_id`          BIGINT UNSIGNED NOT NULL,
    `user_id`           VARCHAR(36),
    `deposit_case_id`   BIGINT UNSIGNED,
    `amount`            BIGINT UNSIGNED NOT NULL,
    `currency`          CHAR(3) NOT NULL DEFAULT 'VND',
    `transaction_code`  VARCHAR(128),
    `status`            ENUM('success','failed') NOT NULL DEFAULT 'success',
    `deposited_at`      DATETIME NOT NULL,
    `created_at`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    `approval_status`   ENUM('pending', 'approved') NOT NULL DEFAULT 'pending',
    
    -- fast daily queries
    `deposit_date`      DATE AS (DATE(`deposited_at`)) STORED,
  
    -- Indexes:
    UNIQUE KEY `uk_transaction_code` (`transaction_code`),

    -- Per-alias daily rollups (counts/amounts)
    KEY `ix_deposits_alias_date` (`alias_id`, `deposit_date`),

    -- Per-day “top depositors”, group by alias quickly
    KEY `ix_deposits_date_alias` (`deposit_date`, `alias_id`),

    -- Per-alias time-window scans (e.g., last 7d activity)
    KEY `ix_deposits_alias_ts` (`alias_id`, `deposited_at`),

    -- For filtering deposits by deposit_case_id in subqueries
    KEY `idx_deposits_deposit_case_id` (`deposit_case_id`),

    -- For filtering deposits by alias_id
    KEY `idx_deposits_alias_id` (`alias_id`),

    -- For filtering last deposits by alias_id
    KEY `idx_last_deposits_alias_id` (`alias_id`, `deposited_at` DESC),

    PRIMARY KEY (`deposit_id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4;

/* enforce positive amounts (MySQL 8.0 CHECK works) */
ALTER TABLE `pending_deposits`
  ADD CONSTRAINT `chk_pending_deposits_amount_pos` CHECK (`amount` > 0);

-- Add Foreign Keys

-- ====================================
-- Add Foreign Key for table platforms
-- ====================================
ALTER TABLE `platforms` 
    ADD CONSTRAINT `platforms_type_id_fkey` 
    FOREIGN KEY (`type_id`) REFERENCES `platform_types`(`type_id`) 
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- ====================================
-- Add Foreign Key for table contact_points
-- ====================================
ALTER TABLE `contact_points` 
    ADD CONSTRAINT `contact_points_contact_id_fkey` 
    FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`contact_id`) 
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `contact_points` 
    ADD CONSTRAINT `contact_points_channel_code_fkey` 
    FOREIGN KEY (`channel_code`) REFERENCES `contact_channels`(`channel_code`) 
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- ====================================
-- Add Foreign Key for table alias
-- ====================================
ALTER TABLE `alias` 
    ADD CONSTRAINT `alias_contact_id_fkey` 
    FOREIGN KEY (`contact_id`) REFERENCES `contacts`(`contact_id`) 
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `alias` 
    ADD CONSTRAINT `alias_platform_id_fkey` 
    FOREIGN KEY (`platform_id`) REFERENCES `platforms`(`platform_id`) 
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `alias` 
    ADD CONSTRAINT `alias_vip_status_fkey` 
    FOREIGN KEY (`vip_status`) REFERENCES `vip_status`(`id`) 
    ON DELETE CASCADE ON UPDATE CASCADE;

-- ====================================
-- Add Foreign Key for table registrations
-- ====================================
ALTER TABLE `registrations` 
    ADD CONSTRAINT `registrations_alias_id_fkey` 
    FOREIGN KEY (`alias_id`) REFERENCES `alias`(`alias_id`) 
    ON DELETE CASCADE ON UPDATE CASCADE;

-- ====================================
-- Add Foreign Key for table call_logs
-- ====================================
ALTER TABLE `call_logs` 
    ADD CONSTRAINT `call_logs_alias_id_fkey` 
    FOREIGN KEY (`alias_id`) REFERENCES `alias`(`alias_id`) 
    ON DELETE CASCADE ON UPDATE CASCADE;
    
ALTER TABLE `call_logs` 
    ADD CONSTRAINT `call_logs_point_id_fkey` 
    FOREIGN KEY (`point_id`) REFERENCES `contact_points`(`point_id`) 
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `call_logs` 
    ADD CONSTRAINT `call_logs_user_id_fkey` 
    FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) 
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- ====================================
-- Add Foreign Key for table deposits
-- ====================================
ALTER TABLE `deposits` 
    ADD CONSTRAINT `fk_deposits_alias` 
    FOREIGN KEY (`alias_id`) REFERENCES `alias`(`alias_id`) 
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `deposits` 
    ADD CONSTRAINT `fk_deposits_user` 
    FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) 
    ON DELETE SET NULL ON UPDATE CASCADE;
    
ALTER TABLE `deposits` 
    ADD CONSTRAINT `fk_deposits_deposit_case`
	FOREIGN KEY (`deposit_case_id`) REFERENCES `deposit_cases`(`id`) 
	ON DELETE SET NULL ON UPDATE CASCADE;    
    
-- ========================================
-- Add Foreign Key for table deposit_cases
-- ========================================    
ALTER TABLE `deposit_cases` 
	ADD CONSTRAINT `fk_dep_cases_alias`
    FOREIGN KEY (`alias_id`) REFERENCES `alias`(`alias_id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `deposit_cases`
	  ADD CONSTRAINT `fk_dep_cases_user`
    FOREIGN KEY (`current_user_id`) REFERENCES `user`(`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;
    
    
-- ====================================================
-- Add Foreign Key for table deposit_case_deposits_log
-- ====================================================
ALTER TABLE `deposit_case_deposits_log` 
		ADD CONSTRAINT `fk_dcd_case`
    FOREIGN KEY (`deposit_case_id`) REFERENCES `deposit_cases`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;
    
ALTER TABLE `deposit_case_deposits_log` 
	  ADD CONSTRAINT `fk_dcd_deposit`
    FOREIGN KEY (`deposit_id`) REFERENCES `deposits`(`deposit_id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- ====================================================
-- Add Foreign Key for table deposit_case_assignments
-- ====================================================
ALTER TABLE `deposit_case_assignments` 
	ADD CONSTRAINT `fk_dca_case`
    FOREIGN KEY (`case_id`) REFERENCES `deposit_cases`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `deposit_case_assignments` 
	  ADD CONSTRAINT `fk_dca_user`
    FOREIGN KEY (`user_id`) REFERENCES `user`(`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================
-- Add Foreign Key for table pending_deposits
-- ============================================
ALTER TABLE `pending_deposits` 
    ADD CONSTRAINT `fk_pending_deposits_alias` 
    FOREIGN KEY (`alias_id`) REFERENCES `alias`(`alias_id`) 
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `pending_deposits` 
    ADD CONSTRAINT `fk_pending_deposits_user` 
    FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) 
    ON DELETE CASCADE ON UPDATE CASCADE;
    
ALTER TABLE `pending_deposits` 
    ADD CONSTRAINT `fk_pending_deposits_deposit_case`
	FOREIGN KEY (`deposit_case_id`) REFERENCES `deposit_cases`(`id`) 
	ON DELETE CASCADE ON UPDATE CASCADE;   
