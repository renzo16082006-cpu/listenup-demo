CREATE TABLE collections (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500) NOT NULL,
    cover_emoji VARCHAR(16)  NOT NULL,
    sort_order  INT          NOT NULL DEFAULT 0
);

CREATE TABLE clips (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    collection_id    BIGINT        NOT NULL REFERENCES collections (id),
    youtube_video_id VARCHAR(11)   NOT NULL,
    start_seconds    NUMERIC(7, 2) NOT NULL CHECK (start_seconds >= 0),
    end_seconds      NUMERIC(7, 2) NOT NULL,
    transcript       VARCHAR(300)  NOT NULL CHECK (length(trim(transcript)) > 0),
    level            VARCHAR(2)    NOT NULL CHECK (level IN ('A1', 'A2', 'B1', 'B2', 'C1')),
    accent           VARCHAR(5)    NOT NULL CHECK (accent IN ('US', 'UK', 'OTHER')),
    source_name      VARCHAR(100)  NOT NULL,
    source_url       VARCHAR(500)  NOT NULL,
    -- Los clips de demo son los que puede probar un invitado sin registrarse.
    is_demo          BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ   NOT NULL,
    updated_at       TIMESTAMPTZ   NOT NULL,
    -- La base de datos repite las reglas importantes: aunque un error en el código se saltara
    -- la validación, nunca podría guardarse un clip de duración imposible.
    CONSTRAINT clips_duration_check CHECK (end_seconds - start_seconds BETWEEN 1 AND 20)
);

CREATE INDEX clips_collection_id_idx ON clips (collection_id);

CREATE TABLE clip_hints (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    clip_id  BIGINT      NOT NULL REFERENCES clips (id) ON DELETE CASCADE,
    word     VARCHAR(50) NOT NULL,
    position INT         NOT NULL,
    UNIQUE (clip_id, position)
);

INSERT INTO collections (name, description, cover_emoji, sort_order)
VALUES ('Everyday phrases', 'Short sentences people use every day.', '💬', 1),
       ('Movie trailers', 'Lines from official movie trailers.', '🎬', 2),
       ('TED talks', 'Ideas from TED and TED-Ed speakers.', '🎤', 3),
       ('VOA Learning English', 'Clear and slow news for English learners.', '📰', 4);
