-- Cada tema de gramática tiene ahora tres niveles (EASY, MEDIUM, HARD) y la mejor nota se guarda
-- por nivel. Las notas que ya había eran del tema entero: se quedan como nota de EASY.
ALTER TABLE grammar_scores
    ADD COLUMN difficulty VARCHAR(10) NOT NULL DEFAULT 'EASY'
        CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD'));
ALTER TABLE grammar_scores ALTER COLUMN difficulty DROP DEFAULT;

ALTER TABLE grammar_scores DROP CONSTRAINT grammar_scores_user_id_topic_slug_key;
ALTER TABLE grammar_scores ADD UNIQUE (user_id, topic_slug, difficulty);
