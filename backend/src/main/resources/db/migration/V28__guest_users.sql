-- Invitados: cuentas temporales que se crean con un clic ("Try it as a guest") y se borran a las
-- 24 horas. Todo lo suyo (intentos, palabras, repasos, sesiones...) se va con ellas por las claves
-- ON DELETE CASCADE. Siempre tienen rol USER.
ALTER TABLE users ADD COLUMN guest BOOLEAN NOT NULL DEFAULT FALSE;

-- La limpieza busca invitados viejos por fecha de creación.
CREATE INDEX users_guest_created_at_idx ON users (created_at) WHERE guest;
