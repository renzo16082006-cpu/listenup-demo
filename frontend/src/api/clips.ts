import type { CheckInput, CheckResult, Clip, ClipFilters, Page } from '../types/clip';
import { apiFetch } from './client';

/** `size`: escenas por página (hasta 100; el servidor da 20 si no se dice). */
export function fetchClips(filters: ClipFilters, page: number, size?: number): Promise<Page<Clip>> {
  const query = new URLSearchParams({ page: String(page) });
  if (size !== undefined) {
    query.set('size', String(size));
  }
  for (const [name, value] of Object.entries(filters)) {
    if (value !== undefined) {
      query.set(name, String(value));
    }
  }
  return apiFetch(`/api/clips?${query}`);
}

export function fetchClip(id: number): Promise<Clip> {
  return apiFetch(`/api/clips/${id}`);
}

export function fetchDemoClips(): Promise<Clip[]> {
  return apiFetch('/api/clips/demo');
}

export function checkAnswer(clipId: number, input: CheckInput): Promise<CheckResult> {
  return apiFetch(`/api/clips/${clipId}/check`, { method: 'POST', body: input });
}

/** Frase correcta de una sola parte de la escena ("Show answer"). */
export function revealLine(clipId: number, line: number): Promise<{ transcript: string }> {
  return apiFetch(`/api/clips/${clipId}/lines/${line}/reveal`, { method: 'POST' });
}

/** Corrige una sola parte de la escena; no guarda ningún intento. */
/** Una sola palabra de una parte, sin la puntuación de alrededor (ayuda que elige el usuario). */
export function revealWord(clipId: number, line: number, word: number): Promise<{ word: string }> {
  return apiFetch(`/api/clips/${clipId}/lines/${line}/words/${word}/reveal`, { method: 'POST' });
}

/** `words`: lo escrito en cada hueco de la parte, vacío si no se escribió nada. */
export function checkLine(clipId: number, line: number, words: string[]): Promise<CheckResult> {
  return apiFetch(`/api/clips/${clipId}/lines/${line}/check`, {
    method: 'POST',
    body: { answer: words.filter(Boolean).join(' '), words },
  });
}
