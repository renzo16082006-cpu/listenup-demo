-- Mejor nota de cada usuario en cada tema de gramática. Los temas no están en la base de datos
-- (son contenido fijo en grammar/topics.json), así que se guardan por su slug.
CREATE TABLE grammar_scores (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    topic_slug   VARCHAR(50) NOT NULL,
    best_correct INT         NOT NULL CHECK (best_correct >= 0),
    total        INT         NOT NULL CHECK (total > 0 AND best_correct <= total),
    updated_at   TIMESTAMPTZ NOT NULL,
    UNIQUE (user_id, topic_slug)
);
