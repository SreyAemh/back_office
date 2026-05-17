DELIMITER //

CREATE TRIGGER trg_deposits_after_insert
AFTER INSERT ON deposits
FOR EACH ROW
BEGIN
  IF NEW.alias_id IS NOT NULL THEN
    INSERT INTO alias_sync_queue (alias_id)
    VALUES (NEW.alias_id)
    ON DUPLICATE KEY UPDATE needs_update = 1;
  END IF;

  IF NEW.deposit_case_id IS NOT NULL THEN
    INSERT INTO deposit_case_sync_queue (deposit_case_id)
    VALUES (NEW.deposit_case_id)
    ON DUPLICATE KEY UPDATE needs_update = 1;
  END IF;
END;
//


CREATE TRIGGER trg_deposits_after_update
AFTER UPDATE ON deposits
FOR EACH ROW
BEGIN
  IF OLD.alias_id <> NEW.alias_id THEN
    IF OLD.alias_id IS NOT NULL THEN
      INSERT INTO alias_sync_queue (alias_id)
      VALUES (OLD.alias_id)
      ON DUPLICATE KEY UPDATE needs_update = 1;
    END IF;

    IF NEW.alias_id IS NOT NULL THEN
      INSERT INTO alias_sync_queue (alias_id)
      VALUES (NEW.alias_id)
      ON DUPLICATE KEY UPDATE needs_update = 1;
    END IF;
  END IF;

  IF (OLD.deposit_case_id <=> NEW.deposit_case_id) = 0 THEN

    IF OLD.deposit_case_id IS NOT NULL THEN
      INSERT INTO deposit_case_sync_queue (deposit_case_id)
      VALUES (OLD.deposit_case_id)
      ON DUPLICATE KEY UPDATE needs_update = 1;
    END IF;

    IF NEW.deposit_case_id IS NOT NULL THEN
      INSERT INTO deposit_case_sync_queue (deposit_case_id)
      VALUES (NEW.deposit_case_id)
      ON DUPLICATE KEY UPDATE needs_update = 1;
    END IF;
  END IF;
END;
//


CREATE TRIGGER trg_deposits_after_delete
AFTER DELETE ON deposits
FOR EACH ROW
BEGIN
  IF OLD.alias_id IS NOT NULL THEN
    INSERT INTO alias_sync_queue (alias_id)
    VALUES (OLD.alias_id)
    ON DUPLICATE KEY UPDATE needs_update = 1;
  END IF;

  IF OLD.deposit_case_id IS NOT NULL THEN
    INSERT INTO deposit_case_sync_queue (deposit_case_id)
    VALUES (OLD.deposit_case_id)
    ON DUPLICATE KEY UPDATE needs_update = 1;
  END IF;
END;
//

DELIMITER ;
