import { describe, expect, it } from 'vitest';
import { fitToBlank } from './ClozeLine';

describe('fitToBlank', () => {
  it.each([
    // [hueco, lo escrito, escribiendo, resultado]
    ["____'_", 'thats', true, "that's"],
    ["____'_", "that's", true, "that's"],
    ["____'_", 'that’s', true, "that's"],
    ["____'_", 'that', true, "that'"],
    // Al borrar el apóstrofo puesto solo, se queda borrado.
    ["____'_", 'that', false, 'that'],
    ["____'_", 'thatsss', true, "that's"],
    ['_____', 'couches', true, 'couch'],
    ['_____', "co'uch", true, 'couch'],
    ['____-___', 'shuteye', true, 'shut-eye'],
    ["'_____", 'cause', true, "'cause"],
    ['__', '25', true, '25'],
    ['_____', '', true, ''],
  ])('%s + "%s" → "%s"', (hole, typed, growing, expected) => {
    expect(fitToBlank(hole, typed, growing)).toBe(expected);
  });
});
