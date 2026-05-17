-- Create database
CREATE DATABASE `back_office_api`;
USE `back_office_api`;

-- ======================
-- Table: articles 
-- ======================
CREATE TABLE `articles` (
  `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `domain_id`     INT UNSIGNED NOT NULL,
  `user_id`       VARCHAR(36) DEFAULT '2425b41d-4d71-46b6-a984-b9eecf8283bf',
  `page_id`       BIGINT UNSIGNED,
  `external_url`  VARCHAR(2048) DEFAULT NULL,
  `vendor_link`   VARCHAR(255) DEFAULT NULL,
  `vendor_id`     BIGINT UNSIGNED,
  `article_name`  VARCHAR(255) NOT NULL,
  `note`          TEXT,
  `article_tag`   VARCHAR(255) DEFAULT NULL,
  `article_link`  VARCHAR(2048) DEFAULT NULL,
  `content_type`  VARCHAR(255) NOT NULL DEFAULT 'content writing',
  `status`        ENUM('draft','need_review','published') NOT NULL DEFAULT 'published',
  `indexed`       ENUM('yes','no','na') NOT NULL DEFAULT 'na',
  `word_count`    INT UNSIGNED DEFAULT 0,

  `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`    VARCHAR(36) NOT NULL,
  `updated_by`    VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_articles_domain_name` (`domain_id`,`article_name`),
  KEY `ix_articles_domain` (`domain_id`),
  KEY `ix_articles_status` (`domain_id`,`status`,`updated_at`),
  KEY `ix_articles_type` (`domain_id`,`content_type`),
  KEY `fk_articles_page` (`page_id`),
  KEY `fk_articles_vendor` (`vendor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: audits 
-- ======================
CREATE TABLE `audits` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `domain_id`   INT UNSIGNED NOT NULL,
  `page_id`     BIGINT UNSIGNED,
  `article_id`  BIGINT UNSIGNED,
  `backlink_id` BIGINT UNSIGNED,
  `audit_type`  ENUM('onpage','technical','content','backlink') NOT NULL DEFAULT 'onpage',
  `note`        TEXT,
  `summary`     VARCHAR(255) DEFAULT NULL,
  `status`      ENUM('unchecked','done','failed') NOT NULL DEFAULT 'unchecked',

  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`  VARCHAR(36) NOT NULL,
  `updated_by`  VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  KEY `ix_audits_domain` (`domain_id`,`audit_type`,`status`),
  KEY `fk_audits_page` (`page_id`),
  KEY `fk_audits_article` (`article_id`),
  KEY `fk_audits_backlink` (`backlink_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: backlink_types 
-- ======================
CREATE TABLE `backlink_types` (
  `id`            TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`          VARCHAR(64) NOT NULL,

  `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`    VARCHAR(36) NOT NULL,
  `updated_by`    VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_blt_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: backlinks 
-- ======================
CREATE TABLE `backlinks` (
  `id`                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`           VARCHAR(36) DEFAULT '2425b41d-4d71-46b6-a984-b9eecf8283bf',
  `domain_id`         INT UNSIGNED NOT NULL,
  `source_domain`     VARCHAR(255) DEFAULT NULL,
  `note`              TEXT,
  `source_url`        VARCHAR(2048) NOT NULL,
  `target_url`        VARCHAR(2048) DEFAULT NULL,
  `internal_page_id`  BIGINT UNSIGNED,
  `anchor_text`       VARCHAR(1024) DEFAULT NULL,
  `type_id`           TINYINT UNSIGNED,
  `rel_id`            TINYINT UNSIGNED,
  `status`            ENUM('requested','live','lost','rejected') NOT NULL DEFAULT 'live',
  `indexed`           ENUM('yes','no','na') NOT NULL DEFAULT 'na',
  `price_usd`         DECIMAL(10,2),
  `vendor_id`         BIGINT UNSIGNED,

  `created_at`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`        VARCHAR(36) NOT NULL,
  `updated_by`        VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  KEY `ix_backlinks_domain` (`domain_id`),
  KEY `ix_backlinks_page` (`internal_page_id`),
  KEY `ix_backlinks_status` (`status`,`indexed`),
  KEY `fk_backlinks_type` (`type_id`),
  KEY `fk_backlinks_rel` (`rel_id`),
  KEY `fk_backlinks_vendor` (`vendor_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: devices 
-- ======================
CREATE TABLE `devices` (
  `id`    TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`  ENUM('desktop','mobile','tablet') NOT NULL,
  
  `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`    VARCHAR(36) NOT NULL,
  `updated_by`    VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_device_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: domain_emails 
-- ======================
CREATE TABLE `domain_emails` (
  `id`            BIGINT NOT NULL AUTO_INCREMENT,
  `email`         VARCHAR(255) DEFAULT NULL,
  `email_pw`      VARCHAR(255) DEFAULT NULL,
  
  `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`    VARCHAR(36) NOT NULL,
  `updated_by`    VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: domain_users 
-- ======================
CREATE TABLE `domain_users` (
  `id`            BIGINT NOT NULL AUTO_INCREMENT,
  `user`          VARCHAR(255) DEFAULT NULL,
  `user_pw`       VARCHAR(255) DEFAULT NULL,
  
  `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`    VARCHAR(36) NOT NULL,
  `updated_by`    VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: domains 
-- ======================
CREATE TABLE `domains` (
  `id`              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `domain_name`     VARCHAR(255) NOT NULL,
  `domain_link`     VARCHAR(255) DEFAULT NULL,
  `user_id`         VARCHAR(36) DEFAULT '2425b41d-4d71-46b6-a984-b9eecf8283bf',
  `protocol_id`     TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `subdomain_id`    SMALLINT UNSIGNED,
  `domain_user_id`  BIGINT,
  `domain_email_id` BIGINT,
  `link_entity`     VARCHAR(255) DEFAULT NULL,
  `entity_address`  TEXT,
  `drive_link`      VARCHAR(255) DEFAULT NULL,
  `short_desc`      VARCHAR(255) DEFAULT NULL,
  `long_desc`       TEXT,
  `note`            TEXT,
  `tel`             VARCHAR(255) DEFAULT NULL,

  `created_at`      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`      VARCHAR(36) NOT NULL,
  `updated_by`      VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_domains_name` (`domain_name`),
  KEY `fk_domains_protocol` (`protocol_id`),
  KEY `fk_domains_subdomain` (`subdomain_id`),
  KEY `fk_domains_user_id` (`domain_user_id`),
  KEY `fk_domains_user_email_id` (`domain_email_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: keyword_groups 
-- ======================
CREATE TABLE `keyword_groups` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `domain_id`   INT UNSIGNED NOT NULL,
  `name`        VARCHAR(255) NOT NULL,

  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`  VARCHAR(36) NOT NULL,
  `updated_by`  VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_kwg_domain_name` (`domain_id`,`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: keywords 
-- ======================
CREATE TABLE `keywords` (
  `id`              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `domain_id`       INT UNSIGNED NOT NULL,
  `keyword`         VARCHAR(512) NOT NULL,
  `group_id`        BIGINT UNSIGNED,
  `target_page_id`  BIGINT UNSIGNED,
  `priority`        TINYINT,
  `monthly_volume`  INT,
  `difficulty`      DECIMAL(5,2),

  `created_at`      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`      VARCHAR(36) NOT NULL,
  `updated_by`      VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_keywords_domain_keyword` (`domain_id`,`keyword`),
  KEY `ix_keywords_target` (`target_page_id`),
  KEY `fk_keywords_group` (`group_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ===========================
-- Table: link_rel_attributes 
-- ===========================
CREATE TABLE `link_rel_attributes` (
  `id`          TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(255) NOT NULL,

  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`  VARCHAR(36) NOT NULL,
  `updated_by`  VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_rel_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: locales 
-- ======================
CREATE TABLE `locales` (
  `id`        SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `country`   VARCHAR(2) NOT NULL,
  `language`  VARCHAR(5) NOT NULL,
  `city`      VARCHAR(128) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_locale` (`country`,`language`,`city`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: pages 
-- ======================
CREATE TABLE `pages` (
  `id`                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `domain_id`         INT UNSIGNED NOT NULL,
  `user_id`           VARCHAR(36) DEFAULT '2425b41d-4d71-46b6-a984-b9eecf8283bf',
  `path`              VARCHAR(2048) DEFAULT NULL,
  `canonical_url`     VARCHAR(2048) DEFAULT NULL,
  `http_status`       SMALLINT,
  `indexable`         TINYINT(1),
  `meta_title`        VARCHAR(512) DEFAULT NULL,
  `meta_description`  VARCHAR(1024) DEFAULT NULL,
  `content_hash`      CHAR(64) DEFAULT NULL,

  `created_at`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`        VARCHAR(36) NOT NULL,
  `updated_by`        VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pages_domain_path` (`domain_id`,`path`(512)),
  KEY `ix_pages_domain` (`domain_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: protocols 
-- ======================
CREATE TABLE `protocols` (
  `id`          TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`        ENUM('https','http') NOT NULL,

  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`  VARCHAR(36) NOT NULL,
  `updated_by`  VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_protocol_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: ranks 
-- ======================
CREATE TABLE `ranks` (
  `id`                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `keyword_id`        BIGINT UNSIGNED NOT NULL,
  `rank_date`         DATE NOT NULL,
  `search_engine_id`  TINYINT UNSIGNED NOT NULL,
  `locale_id`         SMALLINT UNSIGNED NOT NULL,
  `device_id`         TINYINT UNSIGNED NOT NULL,
  `position`          SMALLINT NULL,
  `serp_url`          VARCHAR(2048) DEFAULT NULL,
  `page_id`           BIGINT UNSIGNED,

  `created_at`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`        VARCHAR(36) NOT NULL,
  `updated_by`        VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ranks_series` (`keyword_id`,`rank_date`,`search_engine_id`,`locale_id`,`device_id`),
  KEY `fk_ranks_se` (`search_engine_id`),
  KEY `fk_ranks_locale` (`locale_id`),
  KEY `fk_ranks_device` (`device_id`),
  KEY `fk_ranks_page` (`page_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: redirects 
-- ======================
CREATE TABLE `redirects` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `domain_id`   INT UNSIGNED NOT NULL,
  `source_path` VARCHAR(2048) NOT NULL,
  `target_path` VARCHAR(2048) NOT NULL,
  `status_code` SMALLINT NOT NULL DEFAULT 301,
  `notes`       TEXT,

  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`  VARCHAR(36) NOT NULL,
  `updated_by`  VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_redirect` (`domain_id`,`source_path`(512))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: search_engines 
-- ======================
CREATE TABLE `search_engines` (
  `id`          TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(64) NOT NULL,
  `market`      VARCHAR(32) NOT NULL,

  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`  VARCHAR(36) NOT NULL,
  `updated_by`  VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_se_name_market` (`name`,`market`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: subdomains 
-- ======================
CREATE TABLE `subdomains` (
  `id`          SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `label`       VARCHAR(64) NOT NULL,
  `description` VARCHAR(128) DEFAULT NULL,

  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`  VARCHAR(36) NOT NULL,
  `updated_by`  VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`)
  -- UNIQUE KEY `uq_sub_label` (`label`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: tags 
-- ======================
CREATE TABLE `tags` (
  `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(128) NOT NULL,
  `color`       VARCHAR(16) DEFAULT NULL,

  `created_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`  VARCHAR(36) NOT NULL,
  `updated_by`  VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_tags_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: vendors 
-- ======================
CREATE TABLE `vendors` (
  `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`          VARCHAR(255) NOT NULL,
  `site_url`      VARCHAR(255) DEFAULT NULL,
  `contact_name`  VARCHAR(255) DEFAULT NULL,
  `contact_email` VARCHAR(255) DEFAULT NULL,
  `notes`         TEXT,
  `unique_exempt_name` VARCHAR(255) GENERATED ALWAYS AS (CONCAT(`name`, '_', `site_url`)) VIRTUAL NOT NULL,

  `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`    VARCHAR(36) NOT NULL,
  `updated_by`    VARCHAR(36) DEFAULT NULL,
  
  PRIMARY KEY (`id`),
  -- UNIQUE KEY `uq_vendors_name` (`name`) -- Drop this rule because add default name when create from article as "External"
  UNIQUE KEY `uq_vendors_unique_exempt_name` (`unique_exempt_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ======================
-- Table: backlink_log 
-- ======================
CREATE TABLE `backlink_log` (
  `id`                BIGINT UNSIGNED AUTO_INCREMENT NOT NULL,
  `user_id`           VARCHAR(36) DEFAULT NULL,
  `domain_id`         INT UNSIGNED NOT NULL,
  `source_domain`     VARCHAR(255) DEFAULT NULL,
  `note`              TEXT,
  `source_url`        VARCHAR(2048) NOT NULL,
  `target_url`        VARCHAR(2048) DEFAULT NULL,
  `internal_page_id`  BIGINT UNSIGNED,
  `anchor_text`       VARCHAR(1024) DEFAULT NULL,
  `type_id`           TINYINT UNSIGNED,
  `rel_id`            TINYINT UNSIGNED,
  `status`            ENUM('requested','live','lost','rejected'),
  `indexed`           ENUM('yes','no','na'),
  `price_usd`         DECIMAL(10,2),
  `vendor_id`         BIGINT UNSIGNED,
  `reason`            VARCHAR(255) DEFAULT NULL,

  `created_at`        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`        VARCHAR(36) DEFAULT NULL,
  `updated_by`        VARCHAR(36) DEFAULT NULL,

  PRIMARY KEY (`id`),
  INDEX `idx_domain_id` (`domain_id`),
  INDEX `idx_source_url` (`source_url`(255))
);

-- ======================
-- Table: orders 
-- ======================
CREATE TABLE `orders` (
  `id`                  BIGINT UNSIGNED AUTO_INCREMENT NOT NULL,
  `order_type`          VARCHAR(64) NOT NULL,
  `cost`                DECIMAL(15,2),
  `order_status`        ENUM('pending','declined','approved') NOT NULL DEFAULT 'pending',
  `acceptance_status`   ENUM('onhold','paid'),
  `quality_status`      ENUM('not_achieved', 'achieved'),

  -- user ID request from another DB
  `requester_id`        VARCHAR(36) NOT NULL,
  `domain_id`           INT UNSIGNED,
  `article_id`          BIGINT UNSIGNED,
  `backlink_id`         BIGINT UNSIGNED,
  `note`                TEXT,
  `stage`               ENUM('1', '2', '3', '4') NOT NULL DEFAULT '1',

  `created_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`          VARCHAR(36) NOT NULL,
  `updated_by`          VARCHAR(36) NOT NULL,

  PRIMARY KEY (`id`),

  CONSTRAINT `chk_qlt_status`
    CHECK(
      (quality_status IS NULL AND order_status IN ('pending', 'declined'))
      OR
      (quality_status IN ('not_achieved', 'achieved') AND order_status = 'approved')
    ), 

  CONSTRAINT `chk_qlt_status`
    CHECK(
      (acceptance_status IS NULL AND quality_status IS NULL)
      OR
      (acceptance_status IS NULL AND quality_status = 'not_achieved')
      OR
      (acceptance_status IN ('onhold', 'paid') AND quality_status = 'achieved')
    )
);

CREATE TABLE `approved_orders` (
  `order_id`            BIGINT UNSIGNED NOT NULL,

  `created_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`          VARCHAR(36) NOT NULL,
  `updated_by`          VARCHAR(36) NOT NULL,

  PRIMARY KEY (`order_id`),
  UNIQUE KEY `approved_orders_unique` (`order_id`)
);

-- Team limit default
CREATE TABLE `default_limit` (
  `id`                  BIGINT UNSIGNED AUTO_INCREMENT NOT NULL,
  `spend_limit`              DECIMAL(15,2) DEFAULT 0,

  -- Prevent negative values
  CHECK (`spend_limit` >= 0),

  `created_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`          VARCHAR(36) NULL,
  `updated_by`          VARCHAR(36) NULL,

  PRIMARY KEY (`id`),
  UNIQUE INDEX `unique_credits_month` (`created_at`)
);

CREATE TABLE `users_credits` (
  `id`                  BIGINT UNSIGNED AUTO_INCREMENT NOT NULL,
  `user_id`             VARCHAR(36) NOT NULL DEFAULT 0,
  `spend_limit`         DECIMAL(15,2) NOT NULL DEFAULT 0,
  `bonus`               DECIMAL(15,2) DEFAULT 0,
  `spent`               DECIMAL(15,2) DEFAULT 0,
  `remaining_balance`   DECIMAL(15,2) GENERATED ALWAYS AS (`spend_limit` - `spent`) VIRTUAL,

  -- Prevent negative values
  CHECK (`spend_limit` >= 0),
  CHECK (`bonus`  >= 0),
  CHECK (`spent`  >= 0),

  -- Prevent spent from exceeding spend_limit
  -- CHECK (`spent`  <= `spend_limit`),
  
  `created_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`          VARCHAR(36) NULL,
  `updated_by`          VARCHAR(36) NULL,

  PRIMARY KEY (`id`),
  KEY `ix_users_credits_created_at`                     (`created_at`),
  KEY `ix_users_credits_user_id_created_at`             (`user_id`, `created_at`),
  UNIQUE INDEX `unique_users_credits_user_id`           (`user_id`)
);

CREATE TABLE `credits_balance` (
  `id`                  BIGINT UNSIGNED AUTO_INCREMENT NOT NULL,
  `amount`              DECIMAL(15,2) DEFAULT 0,
  `type`                ENUM('bonus', 'spent', 'spend_limit') NOT NULL,
  `user_id`             VARCHAR(36) NOT NULL,

  `created_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`          VARCHAR(36) NOT NULL,
  `updated_by`          VARCHAR(36) NOT NULL,

  PRIMARY KEY (`id`),
  KEY `ix_credits_balance_type`                             (`type`),
  KEY `ix_credits_balance_user_id`                          (`user_id`),
  KEY `ix_credits_balance_created_at`                       (`created_at`),
  KEY `ix_credits_balance_user_id_created_at`               (`user_id`, `created_at`),
  KEY `ix_credits_balance_type_user_id`                     (`type`, `user_id`),
  KEY `ix_credits_balance_type_user_id_created_at`          (`type`, `user_id`, `created_at`)
);

CREATE TABLE `activities_logs` (
  `id`                  BIGINT UNSIGNED AUTO_INCREMENT NOT NULL,
  `type`                ENUM('create', 'delete', 'update') NOT NULL,
  `table_name`          VARCHAR(64) NOT NULL,
  `record_id`           VARCHAR(36) NOT NULL,
  `log_message`         TEXT NOT NULL,

  `created_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_by`          VARCHAR(36) NOT NULL,
  `updated_by`          VARCHAR(36) NOT NULL,

  PRIMARY KEY (`id`),
  KEY `ix_activities_logs_type`                             (`type`),
  KEY `ix_activities_logs_created_at`                       (`created_at`),
  KEY `ix_activities_logs_created_by`                       (`created_by`),
  KEY `ix_activities_logs_type_created_by`                  (`type`, `created_by`),
  KEY `ix_activities_logs_type_created_by_created_at`       (`type`, `created_by`, `created_at`)
);

-- ====================================================
-- Add Foreign Key for table articles
-- ====================================================
ALTER TABLE `articles` 
	 ADD CONSTRAINT `fk_articles_domain` 
	 FOREIGN KEY (`domain_id`) REFERENCES `domains` (`id`) 
	 ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `articles` 
	  ADD CONSTRAINT `fk_articles_page` 
	  FOREIGN KEY (`page_id`) REFERENCES `pages` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;
    
ALTER TABLE `articles` 
	  ADD CONSTRAINT `fk_articles_vendor` 
	  FOREIGN KEY (`vendor_id`) REFERENCES `vendors` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;

-- ====================================================
-- Add Foreign Key for table audits
-- ====================================================
ALTER TABLE `audits` 
	 ADD CONSTRAINT `fk_audits_article` 
	 FOREIGN KEY (`article_id`) REFERENCES `articles` (`id`) 
	 ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `audits` 
	  ADD CONSTRAINT `fk_audits_backlink` 
	  FOREIGN KEY (`backlink_id`) REFERENCES `backlinks` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;
    
ALTER TABLE `audits` 
	  ADD CONSTRAINT `fk_audits_domain` 
	  FOREIGN KEY (`domain_id`) REFERENCES `domains` (`id`) 
	  ON DELETE CASCADE ON UPDATE CASCADE;
	  
ALTER TABLE `audits` 
	  ADD CONSTRAINT `fk_audits_page` 
	  FOREIGN KEY (`page_id`) REFERENCES `pages` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;

-- ====================================================
-- Add Foreign Key for table backlinks
-- ====================================================
ALTER TABLE `backlinks` 
	 ADD CONSTRAINT `fk_backlinks_domain` 
	 FOREIGN KEY (`domain_id`) REFERENCES `domains` (`id`) 
	 ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `backlinks` 
	  ADD CONSTRAINT `fk_backlinks_page` 
	  FOREIGN KEY (`internal_page_id`) REFERENCES `pages` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;
    
ALTER TABLE `backlinks` 
	  ADD CONSTRAINT `fk_backlinks_rel` 
	  FOREIGN KEY (`rel_id`) REFERENCES `link_rel_attributes` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;
	  
ALTER TABLE `backlinks` 
	  ADD CONSTRAINT `fk_backlinks_type` 
	  FOREIGN KEY (`type_id`) REFERENCES `backlink_types` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;
	  
ALTER TABLE `backlinks` 
	  ADD CONSTRAINT `fk_backlinks_vendor` 
	  FOREIGN KEY (`vendor_id`) REFERENCES `vendors` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;

-- ====================================================
-- Add Foreign Key for table domains
-- ====================================================
ALTER TABLE `domains` 
	ADD CONSTRAINT `fk_domains_protocol` 
	FOREIGN KEY (`protocol_id`) REFERENCES `protocols` (`id`) 
	ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `domains` 
	  ADD CONSTRAINT `fk_domains_subdomain` 
	  FOREIGN KEY (`subdomain_id`) REFERENCES `subdomains` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;
    
ALTER TABLE `domains` 
	  ADD CONSTRAINT `fk_domains_user_email_id` 
	  FOREIGN KEY (`domain_email_id`) REFERENCES `domain_emails` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;
	  
ALTER TABLE `domains` 
	  ADD CONSTRAINT `fk_domains_user_id` 
	  FOREIGN KEY (`domain_user_id`) REFERENCES `domain_users` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;

-- ====================================================
-- Add Foreign Key for table keyword_groups
-- ====================================================
ALTER TABLE `keyword_groups` 
	ADD CONSTRAINT `fk_kwg_domain` 
	FOREIGN KEY (`domain_id`) REFERENCES `domains` (`id`) 
	ON DELETE CASCADE ON UPDATE CASCADE;

-- ====================================================
-- Add Foreign Key for table keywords
-- ====================================================
ALTER TABLE `keywords` 
	 ADD CONSTRAINT `fk_keywords_domain` 
	 FOREIGN KEY (`domain_id`) REFERENCES `domains` (`id`) 
	 ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `keywords` 
	  ADD CONSTRAINT `fk_keywords_group` 
	  FOREIGN KEY (`group_id`) REFERENCES `keyword_groups` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;
    
ALTER TABLE `keywords` 
	  ADD CONSTRAINT `fk_keywords_target` 
	  FOREIGN KEY (`target_page_id`) REFERENCES `pages` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;

-- ====================================================
-- Add Foreign Key for table pages
-- ====================================================
ALTER TABLE `pages` 
	 ADD CONSTRAINT `fk_pages_domain` 
	 FOREIGN KEY (`domain_id`) REFERENCES `domains` (`id`) 
	 ON DELETE CASCADE ON UPDATE CASCADE;

-- ====================================================
-- Add Foreign Key for table ranks
-- ====================================================
ALTER TABLE `ranks` 
	 ADD CONSTRAINT `fk_ranks_device` 
	 FOREIGN KEY (`device_id`) REFERENCES `devices` (`id`) 
	 ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `ranks` 
	  ADD CONSTRAINT `fk_ranks_keyword` 
	  FOREIGN KEY (`keyword_id`) REFERENCES `keywords` (`id`) 
	  ON DELETE CASCADE ON UPDATE CASCADE;
    
ALTER TABLE `ranks` 
	  ADD CONSTRAINT `fk_ranks_locale` 
	  FOREIGN KEY (`locale_id`) REFERENCES `locales` (`id`) 
	  ON DELETE RESTRICT ON UPDATE CASCADE;
	  
ALTER TABLE `ranks` 
	  ADD CONSTRAINT `fk_ranks_page` 
	  FOREIGN KEY (`page_id`) REFERENCES `pages` (`id`) 
	  ON DELETE SET NULL ON UPDATE CASCADE;
	  
ALTER TABLE `ranks` 
	  ADD CONSTRAINT `fk_ranks_se` 
	  FOREIGN KEY (`search_engine_id`) REFERENCES `search_engines` (`id`) 
	  ON DELETE RESTRICT ON UPDATE CASCADE;

-- ====================================================
-- Add Foreign Key for table redirects
-- ====================================================
ALTER TABLE `redirects` 
	 ADD CONSTRAINT `fk_redirects_domain` 
	 FOREIGN KEY (`domain_id`) REFERENCES `domains` (`id`) 
	 ON DELETE CASCADE ON UPDATE CASCADE;

-- ====================================================
-- Add Foreign Key for table orders
-- ====================================================
ALTER TABLE `orders` 
	 ADD CONSTRAINT `fk_orders_domain` 
	 FOREIGN KEY (`domain_id`) REFERENCES `domains` (`id`) 
	 ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `orders` 
	 ADD CONSTRAINT `fk_orders_article` 
	 FOREIGN KEY (`article_id`) REFERENCES `articles` (`id`) 
	 ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `orders` 
	 ADD CONSTRAINT `fk_orders_backlink` 
	 FOREIGN KEY (`backlink_id`) REFERENCES `backlinks` (`id`) 
	 ON DELETE CASCADE ON UPDATE CASCADE;

-- ====================================================
-- Add Foreign Key for table approved_orders
-- ====================================================
ALTER TABLE `approved_orders` 
	 ADD CONSTRAINT `fk_approved_orders_order_id` 
	 FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) 
	 ON DELETE CASCADE ON UPDATE CASCADE;