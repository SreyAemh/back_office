DELIMITER //

CREATE EVENT event_set_users_status
ON SCHEDULE EVERY 15 MINUTE
STARTS NOW() + INTERVAL 15 MINUTE
DO
BEGIN

    -- 1. Update user status to 'active' if needed
    UPDATE user u
    JOIN user_daysoff_periods udp ON u.id = udp.user_id
    SET u.status = 'inactive'
    WHERE 
        udp.start_date <= NOW() 
        AND udp.end_date >= NOW() 
        AND u.status <> 'inactive'
        AND u.status <> 'resigned';
    
    -- 2. Update user status to 'active' if needed
    UPDATE user u
    JOIN user_daysoff_periods udp ON u.id = udp.user_id
    SET u.status = 'active'
    WHERE 
        udp.end_date < NOW() 
        AND u.status <> 'active'
        AND u.status <> 'resigned';

    -- 3. Delete the day-off period records that have finished
    DELETE FROM user_daysoff_periods
    WHERE 
        end_date < NOW();
END;
//

DELIMITER ;
