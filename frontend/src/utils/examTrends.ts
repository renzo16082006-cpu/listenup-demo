import type { MockExamResult } from '../types/mockExam';

/** La evolución de una prueba (B2 First · reading): sus notas en %, de la más antigua a la última. */
export type ExamTrend = {
  key: string;
  examId: string;
  paperId: string;
  points: { date: string; percent: number; correct: number; total: number }[];
};

/**
 * Agrupa las notas por examen y prueba (no se mezcla el Reading del B1 con el del B2) y deja solo
 * las que tienen al menos dos, que es cuando ya se ve si sube o baja. Primero, la practicada más
 * recientemente.
 */
export function examTrends(results: MockExamResult[]): ExamTrend[] {
  const byPaper = new Map<string, ExamTrend>();
  // Las notas llegan de la más reciente a la más antigua.
  for (const result of [...results].reverse()) {
    const key = `${result.examId}/${result.paperId}`;
    const trend = byPaper.get(key) ?? {
      key,
      examId: result.examId,
      paperId: result.paperId,
      points: [],
    };
    trend.points.push({
      date: result.createdAt,
      percent: Math.round((result.correct / result.total) * 100),
      correct: result.correct,
      total: result.total,
    });
    byPaper.set(key, trend);
  }
  return [...byPaper.values()]
    .filter((trend) => trend.points.length >= 2)
    .sort((a, b) => b.points.at(-1)!.date.localeCompare(a.points.at(-1)!.date));
}
