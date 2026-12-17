-- XP ganado en cada intento (0 si no se supera).
ALTER TABLE attempts ADD COLUMN xp INT NOT NULL DEFAULT 0 CHECK (xp >= 0);

-- Palabras de la frase correcta que el usuario falló en un intento (para "palabras que más fallo").
CREATE TABLE attempt_missed_words (
    attempt_id BIGINT       NOT NULL REFERENCES attempts (id) ON DELETE CASCADE,
    word       VARCHAR(300) NOT NULL
);

CREATE INDEX attempt_missed_words_attempt_id_idx ON attempt_missed_words (attempt_id);

-- Repetición espaciada (Leitner): cajas 1-4 vuelven a los 1, 3, 7 y 14 días; la caja 5 es
-- "aprendido" y ya no tiene fecha de repaso.
CREATE TABLE review_items (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id        UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    clip_id        BIGINT      NOT NULL REFERENCES clips (id) ON DELETE CASCADE,
    box            INT         NOT NULL CHECK (box BETWEEN 1 AND 5),
    next_review_at TIMESTAMPTZ,
    UNIQUE (user_id, clip_id),
    CONSTRAINT review_items_learned_check CHECK ((box = 5) = (next_review_at IS NULL))
);

CREATE INDEX review_items_user_id_next_review_at_idx ON review_items (user_id, next_review_at);

CREATE TABLE vocabulary (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id          UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    word             VARCHAR(50)  NOT NULL,
    translation      VARCHAR(100) NOT NULL,
    example_sentence VARCHAR(300),
    -- Si se borra el clip, la palabra se queda en el vocabulario del usuario.
    clip_id          BIGINT       REFERENCES clips (id) ON DELETE SET NULL,
    created_at       TIMESTAMPTZ  NOT NULL,
    UNIQUE (user_id, word)
);

-- Sin columna de fecha (decisión D6): la palabra de cada día se elige con "día % número de
-- palabras", así rota sin fin y añadir palabras es solo insertar filas.
CREATE TABLE word_of_the_day (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    word       VARCHAR(50)  NOT NULL UNIQUE,
    meaning_es VARCHAR(200) NOT NULL,
    example_en VARCHAR(300) NOT NULL
);

INSERT INTO word_of_the_day (word, meaning_es, example_en)
VALUES ('serendipity', 'Casualidad afortunada: encontrar algo bueno sin buscarlo.',
        'Meeting my best friend on a delayed train was pure serendipity.'),
       ('bespoke', 'Hecho a medida para una persona o un cliente concreto.',
        'He wore a bespoke suit to the wedding.'),
       ('overkill', 'Exageración: mucho más de lo necesario.',
        'Hiring three lawyers for a parking ticket is overkill.'),
       ('scaffold', 'Andamio; también, estructura inicial que sirve de apoyo.',
        'The workers put up a scaffold to paint the building.'),
       ('cumbersome', 'Engorroso, pesado o difícil de manejar.',
        'The old registration process was slow and cumbersome.'),
       ('ubiquitous', 'Omnipresente, que está en todas partes.',
        'Smartphones have become ubiquitous in everyday life.'),
       ('meticulous', 'Meticuloso, muy cuidadoso con los detalles.',
        'She keeps meticulous notes of every meeting.'),
       ('ephemeral', 'Efímero, que dura muy poco.',
        'Fame on social media is often ephemeral.'),
       ('resilient', 'Resiliente, capaz de recuperarse de los problemas.',
        'Children are often more resilient than we think.'),
       ('candid', 'Franco, sincero; también, una foto tomada sin posar.',
        'Thank you for your candid opinion.'),
       ('mundane', 'Mundano, rutinario, sin nada especial.',
        'He spent the morning on mundane tasks like answering emails.'),
       ('quirky', 'Peculiar, raro de una forma simpática.',
        'The café is full of quirky old furniture.'),
       ('daunting', 'Abrumador, que intimida por su dificultad.',
        'Learning a new language can feel daunting at first.'),
       ('frugal', 'Ahorrador, que gasta muy poco.',
        'They live a frugal life to save for a house.'),
       ('eloquent', 'Elocuente, que se expresa con claridad y fuerza.',
        'She gave an eloquent speech about education.'),
       ('nostalgia', 'Nostalgia, añoranza del pasado.',
        'This song fills me with nostalgia for my school days.'),
       ('procrastinate', 'Procrastinar, dejar las cosas para más tarde.',
        'I always procrastinate when I have to write a report.'),
       ('hindsight', 'Visión retrospectiva: entender algo cuando ya ha pasado.',
        'In hindsight, we should have left earlier.'),
       ('gist', 'La idea principal, lo esencial de algo.',
        'I did not understand every word, but I got the gist.'),
       ('tedious', 'Tedioso, aburrido y largo.',
        'Copying the data by hand was a tedious job.'),
       ('whimsical', 'Caprichoso, fantasioso y divertido.',
        'The book has whimsical drawings of talking animals.'),
       ('plausible', 'Verosímil, que parece razonable o posible.',
        'His excuse sounded plausible, so we believed him.'),
       ('cringe', 'Sentir vergüenza ajena; dar vergüenza.',
        'I cringe every time I watch my first video.'),
       ('staggering', 'Asombroso, impresionante por lo grande.',
        'The project cost a staggering amount of money.'),
       ('mellow', 'Suave, tranquilo, relajado.',
        'We listened to some mellow music after dinner.'),
       ('vivid', 'Vívido, intenso y claro.',
        'I have a vivid memory of my first day at school.'),
       ('ambiguous', 'Ambiguo, que se puede entender de varias formas.',
        'The instructions were ambiguous, so everyone did something different.'),
       ('savvy', 'Espabilado, que sabe mucho de algo práctico.',
        'She is very tech-savvy and fixes all our computers.'),
       ('wholesome', 'Sano, saludable; también, bueno y agradable.',
        'It is a wholesome film that the whole family can enjoy.'),
       ('conundrum', 'Dilema, problema difícil de resolver.',
        'Choosing between the two job offers was a real conundrum.');
