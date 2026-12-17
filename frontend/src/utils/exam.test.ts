import { describe, expect, it } from 'vitest';
import type { Clip } from '../types/clip';
import { gradeExam, pickExamLine } from './exam';

describe('gradeExam', () => {
  it('scores the average accuracy out of ten', () => {
    const grade = gradeExam([
      { level: 'A1', accuracy: 1 },
      { level: 'A1', accuracy: 0.75 },
    ]);

    expect(grade.score).toBe(8.8);
  });

  it('estimates the highest level reached without failing an easier one', () => {
    const grade = gradeExam([
      { level: 'A1', accuracy: 1 },
      { level: 'A2', accuracy: 0.8 },
      { level: 'A2', accuracy: 0.6 },
      { level: 'B1', accuracy: 0.5 },
      // Bien en C1, pero B1 ha fallado antes: no cuenta.
      { level: 'C1', accuracy: 1 },
    ]);

    expect(grade.estimatedLevel).toBe('A2');
  });

  it('gives no level when the easiest one goes wrong', () => {
    expect(gradeExam([{ level: 'B1', accuracy: 0.3 }]).estimatedLevel).toBeNull();
  });

  it('handles an empty exam', () => {
    expect(gradeExam([])).toEqual({ score: 0, estimatedLevel: null });
  });
});

describe('pickExamLine', () => {
  const clipWithLines = (...wordCounts: number[]) =>
    ({
      lines: wordCounts.map((words) => ({
        startSeconds: 0,
        endSeconds: 1,
        blanks: Array.from({ length: words }, () => ({ mask: '___' })),
      })),
    }) as Clip;

  it('picks only among the parts with at least four words', () => {
    const clip = clipWithLines(1, 5, 2, 4);

    expect(pickExamLine(clip, () => 0)).toBe(1);
    expect(pickExamLine(clip, () => 0.99)).toBe(3);
  });

  it('takes the longest part when every part is short', () => {
    expect(pickExamLine(clipWithLines(1, 3, 2), () => 0.5)).toBe(1);
  });
});
