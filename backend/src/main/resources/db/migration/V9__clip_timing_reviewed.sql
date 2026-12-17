-- El ADMIN marca un clip cuando ya ha revisado de oído los tiempos de todas sus líneas, para no
-- volver a repasar lo que ya está bien.
ALTER TABLE clips ADD COLUMN timing_reviewed BOOLEAN NOT NULL DEFAULT FALSE;
