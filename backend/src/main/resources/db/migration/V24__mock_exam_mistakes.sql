-- Preguntas falladas en los exámenes de práctica, para repasarlas más tarde (como las tarjetas):
-- al fallar vuelve en 1 día; cada acierto la aleja (3 y 7 días) y al tercero desaparece.
CREATE TABLE mock_exam_mistakes (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    exam_id        VARCHAR(40) NOT NULL,
    paper_id       VARCHAR(40) NOT NULL,
    item_id        VARCHAR(20) NOT NULL,
    box            INT         NOT NULL DEFAULT 0 CHECK (box >= 0),
    next_review_at TIMESTAMPTZ NOT NULL,
    UNIQUE (user_id, exam_id, paper_id, item_id)
);

CREATE INDEX mock_exam_mistakes_due ON mock_exam_mistakes (user_id, next_review_at);
