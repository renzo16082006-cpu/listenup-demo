import type { VocabularyEntry } from '../types/user';

/** Cajas de repaso, de la 1 (cada día) a la 5 (aprendida). */
export const BOXES = [
  { box: 1, label: 'Every day' },
  { box: 2, label: 'Every 3 days' },
  { box: 3, label: 'Every week' },
  { box: 4, label: 'Every 2 weeks' },
  { box: 5, label: 'Learned' },
];

const LEARNED_BOX = 5;
const UPCOMING_DAYS = 7;

export type DeckSummary = {
  /** Palabras por caja, en el orden de {@link BOXES}. */
  perBox: number[];
  /** Cuántas tocan cada uno de los próximos 7 días (mañana primero), en la hora local. */
  upcoming: { date: Date; count: number }[];
};

/** Resumen de la baraja: cómo se reparten las palabras y cuántas vuelven en los próximos días. */
export function deckSummary(words: VocabularyEntry[], now = new Date()): DeckSummary {
  const perBox = BOXES.map(({ box }) => words.filter((word) => word.box === box).length);
  const today = startOfDay(now);
  const upcoming = Array.from({ length: UPCOMING_DAYS }, (_, index) => {
    const date = addDays(today, index + 1);
    const end = addDays(date, 1);
    const count = words.filter((word) => {
      if (word.box === LEARNED_BOX || !word.nextReviewAt) return false;
      const next = new Date(word.nextReviewAt);
      return next >= date && next < end;
    }).length;
    return { date, count };
  });
  return { perBox, upcoming };
}

/** `count` palabras al azar para practicar sin que cuente para las fechas de repaso. */
export function randomCards(words: VocabularyEntry[], count: number): VocabularyEntry[] {
  const copy = [...words];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy.slice(0, count);
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Sin mayúsculas, tildes, signos ni lo que va entre paréntesis: "¡Asustado!" = "asustado". */
function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[¡!¿?.]/g, '')
    .replace(/’/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Si lo escrito vale como respuesta. La respuesta puede traer varias opciones separadas por comas,
 * punto y coma o barras ("listo, inteligente; elegante"): basta con una.
 */
export function matchesAnswer(typed: string, expected: string): boolean {
  const answer = simplify(typed);
  return answer !== '' && expected.split(/[,;/]/).map(simplify).includes(answer);
}
