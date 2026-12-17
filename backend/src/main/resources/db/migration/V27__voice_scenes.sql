-- Escenas leídas por la voz del navegador: no tienen vídeo de YouTube. Un clip sin vídeo es una
-- escena de voz; sus segundos solo ordenan las frases.
ALTER TABLE clips ALTER COLUMN youtube_video_id DROP NOT NULL;

-- Colecciones de vídeos de terceros que la demo no usa.
DELETE FROM collections c
WHERE c.name IN ('Movie trailers', 'VOA Learning English')
  AND NOT EXISTS (SELECT 1 FROM clips WHERE clips.collection_id = c.id);

UPDATE collections
SET description = 'Short everyday scenes written for this demo and read by your browser''s voice.'
WHERE name = 'Everyday phrases';
