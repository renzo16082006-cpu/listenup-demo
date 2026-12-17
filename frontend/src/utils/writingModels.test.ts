import { describe, expect, it } from 'vitest';
import { checkWriting, type WritingTask } from './writing';

type ExamPart = { items: { id: string; writing?: WritingTask | null }[]; variants?: ExamPart[] };
type ExamFile = { papers: { parts: ExamPart[] }[] };

// El contenido de los exámenes vive en el backend: cada texto modelo tiene que pasar sus propias
// comprobaciones, o el alumno vería un modelo "con fallos".
const exams = import.meta.glob<ExamFile>('../../../backend/src/main/resources/mock-exams/*.json', {
  eager: true,
  import: 'default',
});

describe('writing models', () => {
  it('finds the exam files', () => {
    expect(Object.keys(exams).length).toBeGreaterThanOrEqual(2);
  });

  it.each(Object.entries(exams))('every model in %s passes its own checks', (_file, exam) => {
    for (const paper of exam.papers)
      for (const part of paper.parts)
        // También las otras versiones de cada parte.
        for (const version of [part, ...(part.variants ?? [])])
          for (const item of version.items)
            if (item.writing) {
              const failed = checkWriting(item.writing.model, item.writing).filter((c) => !c.ok);
              expect({ item: item.id, failed }).toEqual({ item: item.id, failed: [] });
            }
  });
});
