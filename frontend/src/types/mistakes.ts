/** De dónde viene un fallo: gramática, examen o dictado de una escena. */
export type MistakeSource = 'GRAMMAR' | 'EXAM' | 'DICTATION';

/** Algo que el usuario ha fallado (una fila de su tabla de fallos). */
export type Mistake = {
  id: number;
  source: MistakeSource;
  /** Tema de gramática, "examen/prueba" o id de la escena. */
  topic: string;
  topicTitle: string;
  /** La frase o pregunta donde lo falló. */
  prompt: string;
  /** Lo que escribió la última vez. */
  lastAnswer: string;
  expected: string;
  timesWrong: number;
  lastWrongAt: string;
  nextReviewAt: string;
  /** Ya acertado bastantes veces en el repaso. */
  mastered: boolean;
};
