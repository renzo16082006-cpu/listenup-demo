-- Todo lo que el usuario ha fallado (gramática, exámenes y dictado), una fila por pregunta o
-- palabra: qué escribió la última vez, qué era lo correcto y cuántas veces lo ha fallado. Así ve
-- en qué se confunde siempre (make / makes) y qué tiene que repasar.
-- Los de gramática vuelven a repasarse como las tarjetas: al fallar, en 1 día; cada acierto lo
-- aleja (3 y 7 días) y al tercero queda como aprendido (mastered_at), sin borrarse.
CREATE TABLE mistakes (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    source         VARCHAR(20)  NOT NULL CHECK (source IN ('GRAMMAR', 'EXAM', 'DICTATION')),
    topic          VARCHAR(80)  NOT NULL,
    topic_title    VARCHAR(200) NOT NULL,
    item           VARCHAR(80)  NOT NULL,
    prompt         VARCHAR(500) NOT NULL,
    last_answer    VARCHAR(300) NOT NULL,
    expected       VARCHAR(300) NOT NULL,
    times_wrong    INT          NOT NULL DEFAULT 1 CHECK (times_wrong > 0),
    box            INT          NOT NULL DEFAULT 0 CHECK (box >= 0),
    next_review_at TIMESTAMPTZ  NOT NULL,
    last_wrong_at  TIMESTAMPTZ  NOT NULL,
    mastered_at    TIMESTAMPTZ,
    UNIQUE (user_id, source, topic, item)
);

CREATE INDEX mistakes_user_recent ON mistakes (user_id, last_wrong_at DESC);
