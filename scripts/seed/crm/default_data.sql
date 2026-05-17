INSERT INTO `platform_types` (`type_id`, `type_name`) VALUES
    (1, 'FR'),
    (2, 'SB'),
    (3, 'SC'),
    (4, 'SW');

INSERT INTO `platforms` (`platform_id`, `type_id`, `platform_name`) VALUES
    (1, 1, 'FI88');

INSERT INTO `contact_channels` (`channel_code`, `channel_name`) VALUES
    ('PH', 'Phone'),
    ('EMAIL', 'EMAIL'),
    ('TELE', 'Telegram'),
    ('LINE', 'LINE'),
    ('ZALO', 'Zalo'),
    ('VB', 'Viber'),
    ('WA', 'Whatsapp'),
    ('DC', 'Discord'),
    ('IN', 'Instagram'),
    ('X', 'X');

INSERT INTO `vip_status` (`id`, `name`) VALUES
    (1, 'VIP'),
    (2, 'Normal'),
    (13,'VIP Private');

