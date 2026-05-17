SET GLOBAL event_scheduler = ON;

DELIMITER //

CREATE EVENT evt_refresh_sync
ON SCHEDULE EVERY 1 MINUTE
DO
BEGIN
  -- =========================
  -- Process alias updates
  -- =========================
  -- Update last_deposit and has_deposited
  UPDATE alias a
  JOIN (
    SELECT 
      d.alias_id,
      MAX(CAST(d.deposited_at AS DATE)) AS last_deposit,
      COUNT(*) > 0 AS has_deposited
    FROM deposits d
    JOIN alias_sync_queue q ON q.alias_id = d.alias_id
    WHERE q.needs_update = 1
    GROUP BY d.alias_id
  ) AS stats ON stats.alias_id = a.alias_id
  SET 
    a.last_deposit = stats.last_deposit,
    a.has_deposited = COALESCE(stats.has_deposited, 0),
    a.updated_at = a.updated_at
  WHERE a.last_deposit IS NULL OR a.last_deposit < stats.last_deposit;

  -- Update last_call_at and last_call_status
  UPDATE alias a
  JOIN (
      SELECT cl.alias_id,
            cl.call_start_at AS last_call_at,
            cl.call_status AS last_call_status
      FROM call_logs cl
      JOIN (
          -- Find the latest call_start_at per alias
          SELECT alias_id, MAX(call_start_at) AS max_call_start
          FROM call_logs
          WHERE alias_id IN (SELECT alias_id FROM alias_sync_queue WHERE needs_update = 1)
          GROUP BY alias_id
      ) AS latest
      ON cl.alias_id = latest.alias_id AND cl.call_start_at = latest.max_call_start
  ) AS stats ON stats.alias_id = a.alias_id
  SET a.last_call_at = stats.last_call_at,
      a.last_call_status = stats.last_call_status,
      a.updated_at = a.updated_at
  WHERE a.last_call_at IS NULL OR a.last_call_at < stats.last_call_at;

  -- Clear alias sync queue
  DELETE FROM alias_sync_queue WHERE needs_update = 1;

  -- =========================
  -- Process deposit case updates
  -- =========================
  UPDATE deposit_cases dc
  JOIN (
    SELECT 
      d.deposit_case_id,
      MAX(d.deposited_at) AS last_deposit_at,
      COUNT(*) AS deposit_count
    FROM deposits d
    JOIN deposit_case_sync_queue q ON q.deposit_case_id = d.deposit_case_id
    WHERE q.needs_update = 1
    GROUP BY d.deposit_case_id
  ) AS stats ON stats.deposit_case_id = dc.id
  SET
    dc.last_deposit_at = stats.last_deposit_at,
    dc.deposit_count = stats.deposit_count,
    dc.priority = CASE WHEN stats.deposit_count > 0 THEN 3 ELSE dc.priority END,
    dc.updated_at = dc.updated_at;

  -- Clear deposit case sync queue
  DELETE FROM deposit_case_sync_queue WHERE needs_update = 1;

END;
//

DELIMITER ;
