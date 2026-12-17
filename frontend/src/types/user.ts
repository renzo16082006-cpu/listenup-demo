export type Role = 'USER' | 'ADMIN';

export type User = {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  /** Invitado: cuenta temporal que se borra a las 24 horas. */
  guest?: boolean;
};

/** Respuesta de login, registro y refresh. El refresh token va aparte, en una cookie httpOnly. */
export type AuthResponse = {
  accessToken: string;
  user: User;
};

export type RecentAttempt = {
  clipId: number;
  clipTitle: string | null;
  accuracy: number;
  passed: boolean;
  answerShown: boolean;
  createdAt: string;
};

export type Progress = {
  clipsCompleted: number;
  attempts: number;
  passedAttempts: number;
  /** Entre 0 y 1. */
  averageAccuracy: number;
  recent: RecentAttempt[];
};

export type WeekStats = {
  /** Lunes de la semana, "2026-11-09". */
  weekStart: string;
  attempts: number;
  averageAccuracy: number;
  xp: number;
};

/** Un examen terminado, tal como se guarda. */
export type ExamResultView = {
  /** Nota de listening sobre 10, con un decimal. */
  listeningScore: number;
  grammarRight: number;
  grammarTotal: number;
  /** A1…C2, o `null` si no salió ningún nivel. */
  estimatedLevel: string | null;
  createdAt: string;
};

export type Stats = {
  streakDays: number;
  totalXp: number;
  mostMissedWords: { word: string; count: number }[];
  weeks: WeekStats[];
  /** La racha más larga que ha tenido nunca. */
  longestStreak: number;
  /** Intentos de cada día de las últimas 16 semanas, desde un lunes hasta hoy. */
  days: { date: string; attempts: number }[];
  /** Lo practicado hoy, por tipo (solo los que hay). */
  today: Partial<Record<'DICTATION' | 'GRAMMAR' | 'CARDS' | 'SOUNDS' | 'EXAM', number>>;
  /** El XP ganado hoy. */
  todayXp: number;
};

export type VocabularyEntry = {
  id: number;
  word: string;
  translation: string;
  exampleSentence: string | null;
  clipId: number | null;
  createdAt: string;
  /** Caja de la tarjeta (1 a 5): sube cada vez que se sabe; en la 5 está aprendida. */
  box: number;
  /** Cuándo vuelve a tocar; `null` si toca ya o si está aprendida. */
  nextReviewAt: string | null;
};

/** Una de las 5 palabras útiles del día. */
export type DailyWord = {
  word: string;
  meaningEs: string;
  exampleEn: string;
};

export type VocabularyInput = {
  word: string;
  translation: string;
  exampleSentence?: string;
  clipId?: number;
};

export type WordOfTheDay = {
  word: string;
  meaningEs: string;
  exampleEn: string;
  /** Un clip donde aparece la palabra, si lo hay. */
  clipId: number | null;
};
