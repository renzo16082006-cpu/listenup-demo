-- Fin propio de cada línea, ajustado a mano por el ADMIN. Si es nulo, la línea acaba donde empieza
-- la siguiente (más el margen que añade el reproductor), como hasta ahora.
ALTER TABLE clip_lines
    ADD COLUMN end_seconds NUMERIC(7, 2) CHECK (end_seconds IS NULL OR end_seconds > start_seconds);
