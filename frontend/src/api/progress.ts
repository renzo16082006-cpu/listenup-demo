import type { Clip } from '../types/clip';
import type { ExamResultView, Progress, Stats } from '../types/user';
import { apiFetch } from './client';

/** Guarda el resultado de un examen terminado (sin XP; cuenta para la racha). */
export function saveExamResult(result: Omit<ExamResultView, 'createdAt'>): Promise<ExamResultView> {
  return apiFetch('/api/exam/results', { method: 'POST', body: result });
}

/** Los últimos exámenes, del más reciente al más antiguo. */
export function fetchExamResults(): Promise<ExamResultView[]> {
  return apiFetch('/api/exam/results');
}

export function fetchProgress(): Promise<Progress> {
  return apiFetch('/api/progress/me');
}

/** Siguiente clip sin superar; `undefined` si ya están todos superados (204). */
export function fetchNextClip(): Promise<Clip | undefined> {
  return apiFetch('/api/clips/next');
}

/** Racha, XP, palabras más falladas y progreso semanal, con los días de la zona horaria local. */
/** Un acierto en el juego de sonidos: da XP (con un tope al día) y cuenta para la racha. */
export function recordSoundRight(): Promise<void> {
  return apiFetch('/api/activity/sound', { method: 'POST' });
}

export function fetchStats(): Promise<Stats> {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return apiFetch(`/api/stats/me?timezone=${encodeURIComponent(timezone)}`);
}

/** Clips que toca repasar hoy (repetición espaciada). */
export function fetchReviewToday(): Promise<Clip[]> {
  return apiFetch('/api/review/today');
}

/** 10 clips al azar para el modo examen (o menos, si no hay tantos). */
export function fetchExamClips(): Promise<Clip[]> {
  return apiFetch('/api/exam/clips');
}
