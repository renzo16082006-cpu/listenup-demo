/** Nivel de un tema: cada uno tiene su banco de ejercicios y su mejor nota. */
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

/** Un paso de un nivel (Easy 1, Easy 2...): una ronda al azar del banco del nivel. */
export type GrammarStepSummary = {
  /** Ejercicios de cada ronda. */
  size: number;
  /** Mejor número de aciertos; `null` si es invitado o aún no lo ha hecho. */
  bestCorrect: number | null;
  /** Ejercicios de esa mejor nota. */
  total: number | null;
};

export type GrammarLevelSummary = {
  level: Difficulty;
  /** Ejercicios del banco de este nivel. */
  exerciseCount: number;
  /** Sus pasos, en orden: hay que aprobar cada uno (8 de 10) para abrir el siguiente. */
  steps: GrammarStepSummary[];
};

export type GrammarTopicSummary = {
  slug: string;
  /** Bloque de la página ("Basic", "Intermediate", "Advanced"). */
  group: string;
  title: string;
  summary: string;
  /** Easy, Medium y Hard, en ese orden. */
  levels: GrammarLevelSummary[];
};

/** Un ejercicio sin la respuesta: el servidor la da al corregirlo. */
export type GrammarExercise = {
  /** Posición en el tema: con ella se corrige. */
  index: number;
  /**
   * Elegir, escribir lo que falta (uno o más huecos), ordenar palabras, tocar la palabra que está
   * mal, reescribir la frase, unir mitades o elegir la frase correcta.
   */
  type: 'CHOICE' | 'TYPE' | 'ORDER' | 'ERROR' | 'REWRITE' | 'MATCH' | 'PICK';
  /** Frase con huecos `___`, la frase que reescribir o con el error, o la instrucción. */
  sentence: string;
  /** Opciones barajadas, palabras para ordenar o, en `MATCH`, los principios en su orden. */
  options: string[] | null;
  /** En `MATCH`, los finales barajados. */
  matches?: string[] | null;
};

/** Corrección de un ejercicio, con la respuesta correcta y por qué (en español). */
export type GrammarCheck = {
  correct: boolean;
  answer: string;
  explanation: string;
  /** La misma explicación en inglés (o la española si aún no hay). */
  explanationEn?: string;
};

/** Una ronda de un tema: ejercicios al azar de un nivel. */
export type GrammarTopic = {
  slug: string;
  title: string;
  summary: string;
  /** Reglas del tema, en español. */
  intro: string[];
  /** Las reglas en inglés (o las españolas si aún no hay). */
  introEn?: string[];
  level: Difficulty;
  /** El paso de esta ronda (desde 0) y cuántos tiene el nivel. */
  step: number;
  stepCount: number;
  exercises: GrammarExercise[];
};

export type GrammarAttemptResult = {
  correct: number;
  total: number;
  bestCorrect: number;
};

/** Un ejercicio del examen, con su tema: se corrige con el `check` de ese tema. */
export type ExamExercise = GrammarExercise & { slug: string; topicTitle: string };
