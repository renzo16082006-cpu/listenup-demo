import type {
  MockExamResult,
  MockExamSummary,
  MockItemResult,
  MockPaper,
  MockReviewPart,
} from '../types/mockExam';
import { apiFetch } from './client';

export function fetchMockExams(): Promise<MockExamSummary[]> {
  return apiFetch('/api/mock-exams');
}

/**
 * Una prueba (reading, writing, listening) sin las respuestas. La semilla elige las versiones de
 * cada parte y el orden de las opciones: con la misma, el mismo examen.
 */
export function fetchMockPaper(exam: string, paper: string, seed: number): Promise<MockPaper> {
  return apiFetch(`/api/mock-exams/${exam}/${paper}?seed=${seed}`);
}

/** Corrige una parte entera en el servidor; las preguntas sin contestar cuentan como falladas. */
export function checkMockPart(
  exam: string,
  paper: string,
  part: string,
  answers: Record<string, string>,
): Promise<MockItemResult[]> {
  return apiFetch(`/api/mock-exams/${exam}/${paper}/${part}/check`, {
    method: 'POST',
    body: { answers },
  });
}

/** Guarda la nota de una prueba terminada (el total lo pone el servidor). */
export function saveMockResult(
  exam: string,
  paper: string,
  correct: number,
): Promise<MockExamResult> {
  return apiFetch(`/api/mock-exams/${exam}/${paper}/results`, {
    method: 'POST',
    body: { correct },
  });
}

/** Las preguntas falladas que toca repasar hoy, por partes. */
export function fetchMockMistakes(): Promise<MockReviewPart[]> {
  return apiFetch('/api/mock-exams/mistakes');
}

/** Quita una nota de Progress (por ejemplo, una de prueba). */
export function deleteMockResult(id: number): Promise<void> {
  return apiFetch(`/api/mock-exams/results/${id}`, { method: 'DELETE' });
}

/** Las últimas notas de los exámenes de práctica. */
export function fetchMockResults(): Promise<MockExamResult[]> {
  return apiFetch('/api/mock-exams/results');
}
