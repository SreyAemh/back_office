-- ======================
-- Trigger: backlink_log 
-- ======================
DELIMITER $$
CREATE PROCEDURE insert_backlink(IN p_domain_id INT, IN p_source_url VARCHAR(2048))
BEGIN
    INSERT INTO backlinks (domain_id, source_url)
    VALUES (p_domain_id, p_source_url)
    ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id);

IF LAST_INSERT_ID() = 0 THEN
    INSERT INTO backlink_log (domain_id, source_url)
    VALUES (p_domain_id, p_source_url);
END IF;
END$$
DELIMITER ;
