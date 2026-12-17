-- Nota de cada prueba de un examen de práctica (B1 Preliminary Reading, Listening...), para ver la
-- evolución en Progress. El Writing no tiene nota automática y no se guarda aquí.
CREATE TABLE mock_exam_results (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    exam_id    VARCHAR(40) NOT NULL,
    paper_id   VARCHAR(40) NOT NULL,
    correct    INT         NOT NULL CHECK (correct >= 0),
    total      INT         NOT NULL CHECK (total >= correct),
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX mock_exam_results_user_created ON mock_exam_results (user_id, created_at);
