-- Líneas de un clip: cada frase de la escena con el segundo en que empieza. Al practicar, el vídeo
-- se pausa al final de cada línea. Un clip sin líneas se trata como una sola línea.
CREATE TABLE clip_lines (
    clip_id       BIGINT        NOT NULL REFERENCES clips (id) ON DELETE CASCADE,
    position      INT           NOT NULL,
    start_seconds NUMERIC(7, 2) NOT NULL CHECK (start_seconds >= 0),
    line_text     VARCHAR(300)  NOT NULL CHECK (length(trim(line_text)) > 0),
    PRIMARY KEY (clip_id, position)
);
