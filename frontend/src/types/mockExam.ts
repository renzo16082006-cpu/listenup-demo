import type { WritingTask } from '../utils/writing';

/** Un examen oficial de práctica (B1 Preliminary...) y sus pruebas. */
export type MockExamSummary = {
  id: string;
  title: string;
  level: string;
  /** questions: preguntas con respuesta (0 en Writing y Mediation). */
  papers: { id: string; title: string; minutes: number; questions: number }[];
};

/** Una línea de un audio de Listening: quién habla (A, B o N, el narrador) y qué dice. */
export type AudioLine = { speaker: string; text: string };

export type MockItemType = 'CHOICE' | 'SHARED' | 'WORD' | 'TRANSFORMATION' | 'WRITING';

export type MockItem = {
  id: string;
  type: MockItemType;
  /** La pregunta, el aviso que hay que entender o el número del hueco. */
  prompt: string;
  /** Opciones propias (solo CHOICE). */
  options: string[] | null;
  /** La tarea de Writing (solo WRITING). */
  writing?: WritingTask | null;
  /** El audio propio de la pregunta (Listening Parts 1 y 2), o null. */
  audio?: AudioLine[] | null;
  /** La palabra en mayúsculas: de la que se forma la respuesta (WORD) o que hay que usar (TRANSFORMATION). */
  keyword?: string | null;
  /** La segunda frase con el hueco ____ (solo TRANSFORMATION). */
  sentence?: string | null;
  /** Lo que vale si está bien (1, o 2 en las transformaciones del B2 First). */
  points: number;
};

export type MockPart = {
  id: string;
  title: string;
  instructions: string;
  /** Texto común de la parte (artículo, texto con huecos), o null. */
  passage: string | null;
  /** Lista común de la que se eligen las respuestas SHARED (A–H), o null. */
  choices: { letter: string; text: string }[] | null;
  /** El audio de toda la parte (Listening Parts 3 y 4), o null. */
  audio?: AudioLine[] | null;
  items: MockItem[];
};

export type MockPaper = {
  id: string;
  title: string;
  minutes: number;
  /** Parte de la nota que aprueba (0.6 = 60 %). */
  passMark: number;
  /** Nivel aproximado según la nota: desde `from` (0.6 = 60 %), `label`. */
  levels: { from: number; label: string }[];
  parts: MockPart[];
};

export type MockItemResult = {
  id: string;
  correct: boolean;
  /** La respuesta buena: el texto de la opción, la letra o la palabra. */
  answer: string;
  explanation: string;
  explanationEn: string;
  /** Lo que se gana: lo que vale la pregunta si está bien, 0 si no. */
  points: number;
};

/** Una parte con las preguntas falladas que toca repasar hoy. */
export type MockReviewPart = {
  examId: string;
  examTitle: string;
  paperId: string;
  paperTitle: string;
  part: MockPart;
};

/** La nota guardada de una prueba (Reading, Listening...). */
export type MockExamResult = {
  id: number;
  examId: string;
  paperId: string;
  /** Los puntos conseguidos (en el B1, los aciertos). */
  correct: number;
  total: number;
  createdAt: string;
};
