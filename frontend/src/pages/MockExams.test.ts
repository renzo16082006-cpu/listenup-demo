import { describe, expect, it } from 'vitest';
import { latestScores } from './MockExams';

describe('latestScores', () => {
  it('keeps the most recent score of each paper', () => {
    const result = (id: number, paperId: string, correct: number, createdAt: string) => ({
      id,
      examId: 'b1-preliminary',
      paperId,
      correct,
      total: 10,
      createdAt,
    });
    const latest = latestScores([
      result(1, 'reading', 4, '2026-11-20T10:00:00Z'),
      result(2, 'reading', 7, '2026-11-21T10:00:00Z'),
      result(3, 'listening', 5, '2026-11-19T10:00:00Z'),
    ]);
    expect(latest.get('b1-preliminary/reading')?.correct).toBe(7);
    expect(latest.get('b1-preliminary/listening')?.correct).toBe(5);
  });
});
