import { describe, expect, it } from 'vitest';
import { examTrends } from './examTrends';

const result = (
  id: number,
  examId: string,
  paperId: string,
  correct: number,
  createdAt: string,
) => ({ id, examId, paperId, correct, total: 20, createdAt });

describe('examTrends', () => {
  it('groups the scores by exam and paper, oldest first, only when there are two or more', () => {
    const trends = examTrends([
      result(4, 'b2-first', 'reading', 15, '2026-11-21T10:00:00Z'),
      result(3, 'b1-preliminary', 'reading', 18, '2026-11-20T10:00:00Z'),
      result(2, 'b2-first', 'reading', 10, '2026-11-19T10:00:00Z'),
      result(1, 'aptis', 'core', 12, '2026-11-18T10:00:00Z'),
    ]);

    expect(trends).toHaveLength(1);
    expect(trends[0].key).toBe('b2-first/reading');
    expect(trends[0].points.map((point) => point.percent)).toEqual([50, 75]);
  });
});
