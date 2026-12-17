import type {
  Difficulty,
  ExamExercise,
  GrammarAttemptResult,
  GrammarCheck,
  GrammarTopic,
  GrammarTopicSummary,
} from '../types/grammar';
import { apiFetch } from './client';

export function fetchGrammarTopics(): Promise<GrammarTopicSummary[]> {
  return apiFetch('/api/grammar/topics');
}

/**
 * Una ronda nueva, al azar, de un paso del nivel. `seen`: los ejercicios de las últimas rondas, que
 * el servidor deja para el final (así repetir un paso no trae las mismas preguntas).
 */
export function fetchGrammarTopic(
  slug: string,
  level: Difficulty,
  step: number,
  seen: number[] = [],
): Promise<GrammarTopic> {
  const query = new URLSearchParams({ level, step: String(step), seen: seen.join(',') });
  return apiFetch(`/api/grammar/topics/${encodeURIComponent(slug)}?${query}`);
}

export function checkGrammarExercise(
  slug: string,
  index: number,
  answer: string,
): Promise<GrammarCheck> {
  return apiFetch(`/api/grammar/topics/${encodeURIComponent(slug)}/exercises/${index}/check`, {
    method: 'POST',
    body: { answer },
  });
}

/** El servidor vuelve a corregir las respuestas de la ronda y guarda la mejor nota del paso. */
export function submitGrammarAttempt(
  slug: string,
  level: Difficulty,
  step: number,
  answers: { index: number; answer: string }[],
): Promise<GrammarAttemptResult> {
  return apiFetch(`/api/grammar/topics/${encodeURIComponent(slug)}/attempts`, {
    method: 'POST',
    body: { level, step, answers },
  });
}

/** 10 ejercicios al azar de todos los temas para el examen (sin respuestas). */
export function fetchExamGrammar(): Promise<ExamExercise[]> {
  return apiFetch('/api/exam/grammar');
}
