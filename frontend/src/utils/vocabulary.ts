import type { VocabularyEntry } from '../types/user';

/** Las palabras por su primera letra, de la A a la Z y cada grupo en orden alfabético. */
export function groupByLetter(entries: VocabularyEntry[]): [string, VocabularyEntry[]][] {
  const sorted = [...entries].sort((a, b) => a.word.localeCompare(b.word, 'en'));
  const groups = new Map<string, VocabularyEntry[]>();
  for (const entry of sorted) {
    const letter = entry.word.charAt(0).toUpperCase();
    groups.set(letter, [...(groups.get(letter) ?? []), entry]);
  }
  return [...groups];
}

/**
 * Parte la frase alrededor de la palabra (sin distinguir mayúsculas y solo palabras enteras):
 * "I agree, really" + "agree" → ["I ", "agree", ", really"]. Las posiciones impares son la palabra.
 */
export function splitAroundWord(sentence: string, word: string): string[] {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return sentence.split(new RegExp(`(?<![\\p{L}'])(${escaped})(?![\\p{L}'])`, 'giu'));
}
