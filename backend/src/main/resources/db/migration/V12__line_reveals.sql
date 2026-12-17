-- Partes de una escena que el usuario ha visto con "Show answer" y que todavía no ha corregido.
-- El servidor las cuenta como pistas al corregir la escena (antes lo hacía solo el navegador y
-- bastaba con recargar la página para que no contaran). Al corregir la escena se borran.
CREATE TABLE line_reveals (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    clip_id     BIGINT      NOT NULL REFERENCES clips (id) ON DELETE CASCADE,
    line        INT         NOT NULL CHECK (line >= 0),
    revealed_at TIMESTAMPTZ NOT NULL,
    UNIQUE (user_id, clip_id, line)
);
