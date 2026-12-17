-- La app ya no usa emojis: las colecciones se muestran solo con su nombre.
ALTER TABLE collections DROP COLUMN cover_emoji;
