-- Resultado de cada examen, para ver la evolución en Progress. La nota la calcula el navegador con
-- correcciones del servidor; es para medirse y no da XP (falsearla no gana nada).
CREATE TABLE exam_results (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id         UUID             NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    listening_score DOUBLE PRECISION NOT NULL CHECK (listening_score BETWEEN 0 AND 10),
    grammar_right   INT              NOT NULL CHECK (grammar_right >= 0),
    grammar_total   INT              NOT NULL CHECK (grammar_total >= grammar_right),
    estimated_level VARCHAR(2),
    created_at      TIMESTAMPTZ      NOT NULL
);

CREATE INDEX exam_results_user_created ON exam_results (user_id, created_at);
