import { type Clip, LEVELS, type Level } from '../types/clip';

export type ExamAnswer = { level: Level; accuracy: number };

export type ExamGrade = {
  /** Nota de 0 a 10, con un decimal. */
  score: number;
  /** Nivel orientativo; `null` si ni siquiera el nivel más fácil del examen salió bien. */
  estimatedLevel: Level | null;
};

/** Precisión media mínima en un nivel para considerar que se domina. */
export const LEVEL_PASS_ACCURACY = 0.7;

/**
 * Nota del examen y nivel orientativo (no oficial). Se recorren los niveles del examen de más
 * fácil a más difícil; el nivel estimado es el último en el que la precisión media llega al 70 %,
 * siempre que los anteriores también lleguen.
 */
export function gradeExam(answers: ExamAnswer[]): ExamGrade {
  if (answers.length === 0) {
    return { score: 0, estimatedLevel: null };
  }
  const score = Math.round(average(answers.map((answer) => answer.accuracy)) * 100) / 10;

  let estimatedLevel: Level | null = null;
  for (const level of LEVELS) {
    const atLevel = answers.filter((answer) => answer.level === level);
    if (atLevel.length === 0) {
      continue;
    }
    if (average(atLevel.map((answer) => answer.accuracy)) < LEVEL_PASS_ACCURACY) {
      break;
    }
    estimatedLevel = level;
  }
  return { score, estimatedLevel };
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Palabras mínimas de una parte para que valga como pregunta del listening. */
export const MIN_EXAM_LINE_WORDS = 4;

/**
 * Parte de la escena que se pregunta en el listening: una al azar entre las que tienen al menos
 * {@link MIN_EXAM_LINE_WORDS} palabras ("Hi." no mide nada); si no hay ninguna, la más larga.
 */
export function pickExamLine(clip: Clip, random: () => number = Math.random): number {
  const long = clip.lines
    .map((line, index) => ({ index, words: line.blanks.length }))
    .filter((line) => line.words >= MIN_EXAM_LINE_WORDS);
  if (long.length > 0) {
    return long[Math.floor(random() * long.length)].index;
  }
  const sizes = clip.lines.map((line) => line.blanks.length);
  return sizes.indexOf(Math.max(...sizes));
}
