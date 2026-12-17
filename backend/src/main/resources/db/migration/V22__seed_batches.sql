-- Tandas de escenas (seed/batches/*.json) ya importadas: cada una entra una sola vez, así las
-- escenas que se borren a mano no vuelven al arrancar.
CREATE TABLE seed_batches (
    name        VARCHAR(200) PRIMARY KEY,
    imported_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
