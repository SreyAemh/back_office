DELIMITER //

-- After insert into call_logs
CREATE TRIGGER trg_call_logs_after_insert
AFTER INSERT ON call_logs
FOR EACH ROW
BEGIN
  -- Only insert into alias_sync_queue if alias_id is not NULL
  IF NEW.alias_id IS NOT NULL THEN
    INSERT INTO alias_sync_queue (alias_id)
    VALUES (NEW.alias_id)
    ON DUPLICATE KEY UPDATE needs_update = 1;
  END IF;
END;
//

-- After update of call_logs
CREATE TRIGGER trg_call_logs_after_update
AFTER UPDATE ON call_logs
FOR EACH ROW
BEGIN
  -- When alias_id changes, queue both old and new alias updates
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

  ELSE
    -- When call_start_at or call_status changes, queue the alias for update
    IF OLD.call_start_at <> NEW.call_start_at OR OLD.call_status <> NEW.call_status THEN
      IF NEW.alias_id IS NOT NULL THEN
        INSERT INTO alias_sync_queue (alias_id)
        VALUES (NEW.alias_id)
        ON DUPLICATE KEY UPDATE needs_update = 1;
      END IF;
    END IF;
  END IF;
END;
//

-- After delete of call_logs
CREATE TRIGGER trg_call_logs_after_delete
AFTER DELETE ON call_logs
FOR EACH ROW
BEGIN
  -- Only insert into alias_sync_queue if alias_id is not NULL
  IF OLD.alias_id IS NOT NULL THEN  
    INSERT INTO alias_sync_queue (alias_id)
    VALUES (OLD.alias_id)
    ON DUPLICATE KEY UPDATE needs_update = 1;
  END IF;
END;
//

DELIMITER ;
