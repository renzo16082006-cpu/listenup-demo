-- Palabras que el usuario ha pedido con "Help with word" y que todavía no ha corregido. Como las
-- partes reveladas: el servidor las cuenta como pistas al corregir la escena (antes solo lo decía el
-- navegador, y bastaba con pedirlas a la API sin contarlas). Al corregir la escena se borran.
CREATE TABLE word_reveals (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    clip_id     BIGINT      NOT NULL REFERENCES clips (id) ON DELETE CASCADE,
    line        INT         NOT NULL CHECK (line >= 0),
    word        INT         NOT NULL CHECK (word >= 0),
    revealed_at TIMESTAMPTZ NOT NULL,
    UNIQUE (user_id, clip_id, line, word)
);
