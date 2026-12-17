-- Cada nivel de un tema se divide ahora en pasos (Easy 1, Easy 2...) con ejercicios fijos, y la
-- mejor nota se guarda por paso. Las notas que ya había cuentan como nota del primer paso.
ALTER TABLE grammar_scores ADD COLUMN step INT NOT NULL DEFAULT 0 CHECK (step >= 0);
ALTER TABLE grammar_scores ALTER COLUMN step DROP DEFAULT;

ALTER TABLE grammar_scores DROP CONSTRAINT grammar_scores_user_id_topic_slug_difficulty_key;
ALTER TABLE grammar_scores ADD UNIQUE (user_id, topic_slug, difficulty, step);
