-- Tarjetas de "My words": cada palabra lleva su caja Leitner (1 a 5, como el repaso de escenas) y
-- cuándo vuelve a tocar. Sin fecha = toca ya (una palabra recién guardada). En la caja 5 está
-- aprendida y no vuelve.
ALTER TABLE vocabulary
    ADD COLUMN box            INT NOT NULL DEFAULT 1 CHECK (box BETWEEN 1 AND 5),
    ADD COLUMN next_review_at TIMESTAMPTZ;
