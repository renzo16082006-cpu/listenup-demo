CREATE TABLE users (
    id            UUID         PRIMARY KEY,
    -- Se guarda siempre en minúsculas, así "Ana@x.com" y "ana@x.com" son la misma cuenta.
    email         VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    display_name  VARCHAR(50)  NOT NULL,
    role          VARCHAR(5)   NOT NULL CHECK (role IN ('USER', 'ADMIN')),
    created_at    TIMESTAMPTZ  NOT NULL
);

-- Solo se guarda el hash SHA-256 del refresh token: si alguien leyera la tabla, no podría usarlos.
CREATE TABLE refresh_tokens (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX refresh_tokens_user_id_idx ON refresh_tokens (user_id);

CREATE TABLE attempts (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id      UUID             NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- Si el ADMIN borra un clip, sus intentos se borran con él.
    clip_id      BIGINT           NOT NULL REFERENCES clips (id) ON DELETE CASCADE,
    user_answer  VARCHAR(500)     NOT NULL,
    accuracy     DOUBLE PRECISION NOT NULL CHECK (accuracy BETWEEN 0 AND 1),
    passed       BOOLEAN          NOT NULL,
    hints_used   INT              NOT NULL CHECK (hints_used >= 0),
    replays      INT              NOT NULL CHECK (replays >= 0),
    answer_shown BOOLEAN          NOT NULL,
    created_at   TIMESTAMPTZ      NOT NULL
);

CREATE INDEX attempts_user_id_created_at_idx ON attempts (user_id, created_at DESC);
CREATE INDEX attempts_clip_id_idx ON attempts (clip_id);
