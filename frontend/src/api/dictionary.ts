import type { DictionaryEntry, Pronunciation, SpanishEntry } from '../types/dictionary';
import { apiFetch } from './client';

export function lookUpWord(word: string): Promise<DictionaryEntry> {
  return apiFetch(`/api/dictionary/${encodeURIComponent(word)}`);
}

/** Traducción automática de una frase entera al español (404 si no hay). */
export function translateSentence(text: string): Promise<{ text: string; spanish: string }> {
  return apiFetch(`/api/dictionary/translate?text=${encodeURIComponent(text)}`);
}

export function fetchSpanish(word: string): Promise<SpanishEntry> {
  return apiFetch(`/api/dictionary/${encodeURIComponent(word)}/spanish`);
}

export function fetchPronunciation(word: string): Promise<Pronunciation> {
  return apiFetch(`/api/dictionary/${encodeURIComponent(word)}/pronunciation`);
}
