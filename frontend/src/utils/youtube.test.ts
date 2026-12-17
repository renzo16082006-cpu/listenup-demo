import { describe, expect, it } from 'vitest';
import { extractYouTubeId } from './youtube';

// Identificador inventado, solo con el formato correcto (11 caracteres).
const ID = 'aB3_dE-6789';

describe('extractYouTubeId', () => {
  it.each([
    ID,
    `  ${ID}  `,
    `https://www.youtube.com/watch?v=${ID}`,
    `http://youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?t=42s&v=${ID}&list=PL123`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?t=30`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}?start=5`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/live/${ID}`,
  ])('extracts the video id from %s', (input) => {
    expect(extractYouTubeId(input)).toBe(ID);
  });

  it.each([
    '',
    '   ',
    'REPLACE_ME',
    'not a url',
    'https://www.youtube.com/',
    'https://www.youtube.com/watch',
    'https://www.youtube.com/watch?v=too-short',
    `https://www.youtube.com/channel/${ID}`,
    `https://vimeo.com/watch?v=${ID}`,
    `https://evil.example/youtube.com/watch?v=${ID}`,
    `https://notyoutube.com/watch?v=${ID}`,
    `ftp://youtube.com/watch?v=${ID}`,
  ])('rejects "%s"', (input) => {
    expect(extractYouTubeId(input)).toBeNull();
  });
});
