export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;
export type Level = (typeof LEVELS)[number];

export const ACCENTS = ['US', 'UK', 'OTHER'] as const;
export type Accent = (typeof ACCENTS)[number];

export type Collection = {
  id: number;
  name: string;
  description: string;
  sortOrder: number;
  /** Cuántos clips tiene. */
  clipCount: number;
};

export type CollectionInput = Omit<Collection, 'id' | 'clipCount'>;

/** Clip público: nunca incluye la transcripción. */
export type Clip = {
  id: number;
  collectionId: number;
  collectionName: string;
  /** "At the café · scene 1"; `null` si no tiene. */
  title: string | null;
  /** `null` en una escena de voz: no hay vídeo y la lee el navegador. */
  youtubeVideoId: string | null;
  startSeconds: number;
  endSeconds: number;
  level: Level;
  accent: Accent;
  sourceName: string;
  sourceUrl: string;
  /** Los clips de demo se pueden practicar sin cuenta. */
  demo: boolean;
  hints: string[];
  /** Frases de la escena: el vídeo se pausa al final de cada una. */
  lines: ClipLine[];
};

/** Una frase de la escena, sin su texto: cuándo suena y la forma de sus palabras. */
export type ClipLine = {
  startSeconds: number;
  endSeconds: number;
  /** El fin lo ajustó el ADMIN a mano: se corta justo ahí, sin margen. */
  exactEnd?: boolean;
  blanks: Blank[];
  /** Solo en escenas de voz: el texto que lee el navegador. */
  spoken?: string;
};

/** Hueco de una palabra: `mask` es la palabra con las letras cambiadas por "_" ("___'_,"). */
export type Blank = {
  mask: string;
  /** Posición en `hints` si esta palabra es una pista. */
  hint?: number;
  /** La palabra ya escrita si es una expresión ("Oh", "uh-huh"): sale puesta y no se edita. */
  given?: string;
};

/** Frase de la escena tal como la guarda el ADMIN: dónde empieza, dónde acaba y qué se dice. */
export type TranscriptLineInput = {
  startSeconds: number;
  /** Fin ajustado a mano; sin él, la línea acaba donde empieza la siguiente. */
  endSeconds?: number | null;
  text: string;
};

/** Clip completo, con transcripción. Solo lo recibe el panel de administración. */
export type AdminClip = Omit<Clip, 'lines'> & {
  transcript: string;
  /** Vacío si el clip es una sola frase. */
  lines: TranscriptLineInput[];
  /** El ADMIN ya ha revisado de oído los tiempos de todas las líneas. */
  timingReviewed: boolean;
};

export type ClipInput = Omit<AdminClip, 'id' | 'collectionName' | 'youtubeVideoId'> & {
  youtubeUrl: string;
};

export type ClipFilters = {
  collection?: number;
  level?: Level;
  accent?: Accent;
};

export type Page<T> = {
  items: T[];
  page: number;
  totalPages: number;
  totalItems: number;
};

export type TokenStatus = 'CORRECT' | 'MISSPELLED' | 'WRONG' | 'MISSING' | 'EXTRA';

export type CheckToken = {
  /** Lo que escribió el usuario; no existe si la palabra falta (MISSING). */
  text?: string;
  /** La palabra correcta; solo llega cuando el clip está superado. */
  expected?: string;
  status: TokenStatus;
};

export type CheckResult = {
  tokens: CheckToken[];
  /** Entre 0 y 1. */
  accuracy: number;
  passed: boolean;
  /** Frase correcta; llega con la parte superada o con la escena terminada. */
  transcript?: string;
  /** XP ganado; solo llega si el usuario ha iniciado sesión. */
  xp?: number;
  /** Estado de cada casilla, en orden (sin decir qué palabra iba). */
  boxes?: TokenStatus[];
};

export type CheckInput = {
  answer: string;
  hintsUsed: number;
  replays: number;
  /** Lo escrito en cada hueco de la escena: el servidor corrige cada uno con su palabra. */
  words: string[];
};
