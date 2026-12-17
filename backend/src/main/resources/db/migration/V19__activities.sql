-- Práctica que no es un dictado: una ronda de gramática, una tarjeta repasada, un acierto en el
-- juego de sonidos. Cuenta para la racha, el calendario y el XP igual que los intentos de dictado.
CREATE TABLE activities (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    kind       VARCHAR(20) NOT NULL,
    xp         INT         NOT NULL CHECK (xp >= 0),
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX activities_user_created ON activities (user_id, created_at);
