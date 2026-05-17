-- ======================
-- Triggers: deposit_cases priority and generated columns
-- ======================
DELIMITER $$

CREATE TRIGGER trg_deposit_cases_before_ins
BEFORE INSERT ON deposit_cases
FOR EACH ROW
BEGIN
  -- Set priority based on deposit_count and frozen_count
  IF NEW.deposit_count > 0 THEN
    SET NEW.priority = 3;
  ELSEIF NEW.deposit_count <= 0 AND NEW.frozen_count > 0 THEN
    SET NEW.priority = 1;
  ELSE
    SET NEW.priority = 2;
  END IF;
  
  -- Set open_alias_id only if status is 'open'
  IF NEW.status = 'open' THEN
    SET NEW.open_alias_id = NEW.alias_id;
  ELSE
    SET NEW.open_alias_id = NULL;
  END IF;

END$$

CREATE TRIGGER trg_deposit_cases_before_upd
BEFORE UPDATE ON deposit_cases
FOR EACH ROW
BEGIN
  -- Set priority based on deposit_count and frozen_count
  IF NEW.deposit_count > 0 THEN
    SET NEW.priority = 3;
  ELSEIF NEW.deposit_count <= 0 AND NEW.frozen_count > 0 THEN
    SET NEW.priority = 1;
  ELSE
    SET NEW.priority = 2;
  END IF;
  
  -- Set open_alias_id only if status is 'open'
  IF NEW.status = 'open' THEN
    SET NEW.open_alias_id = NEW.alias_id;
  ELSE
    SET NEW.open_alias_id = NULL;
  END IF;

END$$

CREATE TRIGGER trg_deposit_case_assignments_before_ins
BEFORE INSERT ON deposit_case_assignments
FOR EACH ROW
BEGIN
  -- Set active_case_id only if unassigned_at is NULL
  IF NEW.unassigned_at IS NULL THEN
    SET NEW.active_case_id = NEW.case_id;
  ELSE
    SET NEW.active_case_id = NULL;
  END IF;

END$$

CREATE TRIGGER trg_deposit_case_assignments_before_upd
BEFORE UPDATE ON deposit_case_assignments
FOR EACH ROW
BEGIN
  -- Set active_case_id only if unassigned_at is NULL
  IF NEW.unassigned_at IS NULL THEN
    SET NEW.active_case_id = NEW.case_id;
  ELSE
    SET NEW.active_case_id = NULL;
  END IF;
  
END$$

DELIMITER ;

