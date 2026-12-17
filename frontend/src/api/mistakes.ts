import type { ExamExercise } from '../types/grammar';
import type { Mistake } from '../types/mistakes';
import { apiFetch } from './client';

/** Todos los fallos del usuario (gramática, exámenes y escenas), los más recientes primero. */
export function fetchMistakes(): Promise<Mistake[]> {
  return apiFetch('/api/mistakes');
}

/** Los ejercicios de gramática fallados que tocan hoy o, con `all`, todos los no aprendidos. */
export function fetchGrammarReview(all: boolean): Promise<ExamExercise[]> {
  return apiFetch(`/api/mistakes/grammar${all ? '?all=true' : ''}`);
}

/** Diez ejercicios al azar de todos los temas de un bloque ("Basic"...). */
export function fetchMixedRound(group: string): Promise<ExamExercise[]> {
  return apiFetch(`/api/grammar/topics/practice/mixed?group=${encodeURIComponent(group)}`);
}

/** Prueba de nivel de un bloque: dos ejercicios de cada tema. */
export function fetchPlacementTest(group: string): Promise<ExamExercise[]> {
  return apiFetch(`/api/grammar/topics/practice/placement?group=${encodeURIComponent(group)}`);
}
