DELIMITER //
-- BEFORE INSERT
CREATE TRIGGER trg_orders_bi
BEFORE INSERT ON orders
FOR EACH ROW
BEGIN
  IF NEW.order_status <> 'approved' THEN
    -- quality & acceptance are not applicable
    SET NEW.quality_status    = NULL;
    SET NEW.acceptance_status = NULL;

  ELSE
    -- order_status = 'approved'

    -- quality_status must be NOT NULL to satisfy chk_qlt_status
    IF NEW.quality_status IS NULL THEN
      SET NEW.quality_status = 'not_achieved';
    END IF;

    -- acceptance only meaningful when quality = 'achieved'
    IF NEW.quality_status <> 'achieved' THEN
      SET NEW.acceptance_status = NULL;
    ELSE
      -- quality = 'achieved'
      IF NEW.acceptance_status IS NULL THEN
        SET NEW.acceptance_status = 'onhold';
      END IF;
    END IF;
  END IF;
END//
 
-- BEFORE UPDATE
CREATE TRIGGER trg_orders_bu
BEFORE UPDATE ON orders
FOR EACH ROW
BEGIN
  IF NEW.order_status <> 'approved' THEN
    -- moving out of (or staying out of) approved:
    -- both must be NULL
    SET NEW.quality_status    = NULL;
    SET NEW.acceptance_status = NULL;

  ELSE
    -- staying/entering approved

    -- enforce non-null quality_status
    IF NEW.quality_status IS NULL THEN
      SET NEW.quality_status = 'not_achieved';
    END IF;

    -- enforce acceptance logic
    IF NEW.quality_status <> 'achieved' THEN
      -- can't have acceptance if not achieved
      SET NEW.acceptance_status = NULL;
    ELSE
      -- achieved: acceptance must be onhold/paid, default to onhold if NULL
      IF NEW.acceptance_status IS NULL THEN
        SET NEW.acceptance_status = 'onhold';
      END IF;
    END IF;
  END IF;
END//
DELIMITER ;
