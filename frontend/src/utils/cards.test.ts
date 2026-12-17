import { describe, expect, it } from 'vitest';
import type { VocabularyEntry } from '../types/user';
import { deckSummary, matchesAnswer, randomCards } from './cards';

const word = (id: number, box: number, nextReviewAt: string | null): VocabularyEntry => ({
  id,
  word: `word${id}`,
  translation: '',
  exampleSentence: null,
  clipId: null,
  createdAt: '2026-11-01T10:00:00Z',
  box,
  nextReviewAt,
});

describe('deckSummary', () => {
  // Lunes 17 a mediodía, hora local.
  const now = new Date(2026, 10, 17, 12, 0);
  const local = (day: number, hour: number) => new Date(2026, 10, day, hour).toISOString();

  it('counts the words in each box', () => {
    const words = [word(1, 1, null), word(2, 1, null), word(3, 3, null), word(4, 5, null)];
    expect(deckSummary(words, now).perBox).toEqual([2, 0, 1, 0, 1]);
  });

  it('counts the words that come back on each of the next seven days', () => {
    const words = [
      word(1, 1, local(18, 9)),
      word(2, 2, local(18, 23)),
      word(3, 3, local(20, 8)),
      // Hoy (ya tocan) y dentro de más de una semana no salen.
      word(4, 1, local(17, 9)),
      word(5, 4, local(30, 9)),
    ];
    const { upcoming } = deckSummary(words, now);

    expect(upcoming).toHaveLength(7);
    expect(upcoming[0].date.getDate()).toBe(18);
    expect(upcoming.map((day) => day.count)).toEqual([2, 0, 1, 0, 0, 0, 0]);
  });
});

describe('randomCards', () => {
  it('picks different cards without repeating any', () => {
    const words = [1, 2, 3, 4, 5].map((id) => word(id, 1, null));
    const picked = randomCards(words, 3);

    expect(picked).toHaveLength(3);
    expect(new Set(picked.map((card) => card.id)).size).toBe(3);
    expect(randomCards(words, 10)).toHaveLength(5);
  });
});

describe('matchesAnswer', () => {
  it('accepts any of the options, without caring about case, accents or signs', () => {
    expect(matchesAnswer('listo', 'listo, inteligente; elegante')).toBe(true);
    expect(matchesAnswer(' Elegante ', 'listo, inteligente; elegante')).toBe(true);
    expect(matchesAnswer('timido', 'tímido')).toBe(true);
    expect(matchesAnswer('¡Asustado!', 'asustado')).toBe(true);
    expect(matchesAnswer('quedarse sin', 'quedarse sin (algo)')).toBe(true);
    expect(matchesAnswer('Don’t', "don't")).toBe(true);
  });

  it('refuses other words and an empty answer', () => {
    expect(matchesAnswer('rápido', 'listo, inteligente')).toBe(false);
    expect(matchesAnswer('list', 'listo')).toBe(false);
    expect(matchesAnswer('  ', 'listo')).toBe(false);
  });
});
