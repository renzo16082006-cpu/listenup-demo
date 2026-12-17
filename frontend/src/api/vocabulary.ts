import type { DailyWord, VocabularyEntry, VocabularyInput, WordOfTheDay } from '../types/user';
import { apiFetch } from './client';

export function fetchVocabulary(): Promise<VocabularyEntry[]> {
  return apiFetch('/api/vocabulary');
}

export function addWord(input: VocabularyInput): Promise<VocabularyEntry> {
  return apiFetch('/api/vocabulary', { method: 'POST', body: input });
}

export function deleteWord(id: number): Promise<void> {
  return apiFetch(`/api/vocabulary/${id}`, { method: 'DELETE' });
}

export function fetchWordOfTheDay(): Promise<WordOfTheDay> {
  return apiFetch('/api/word-of-the-day');
}

/** Tarjetas de "My words" que tocan repasar hoy. */
export function fetchDueWords(): Promise<VocabularyEntry[]> {
  return apiFetch('/api/vocabulary/due');
}

/** Apunta si sabía la palabra: sube de caja o vuelve a la primera. */
export function reviewWord(id: number, known: boolean): Promise<VocabularyEntry> {
  return apiFetch(`/api/vocabulary/${id}/review`, { method: 'POST', body: { known } });
}

/** Las 5 palabras útiles del día (iguales para todos). */
export function fetchDailyWords(): Promise<DailyWord[]> {
  return apiFetch('/api/daily-words');
}
