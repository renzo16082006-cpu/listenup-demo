import type { Mistake, MistakeSource } from '../types/mistakes';
import type { CheckToken } from '../types/clip';

/** Una confusión que se repite: lo que escribe y lo que era (make → makes). */
export type Confusion = { wrote: string; right: string; times: number };

/** Los fallos de un tema, examen o escena. */
export type TopicMistakes = {
  source: MistakeSource;
  topic: string;
  title: string;
  /** Veces falladas en total. */
  times: number;
  /** Preguntas o palabras distintas. */
  count: number;
  learned: number;
};

const NO_ANSWER = '(no answer)';

const clean = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[.,!?;:]+$/g, '')
    .trim();

/**
 * Las confusiones más repetidas en todas partes: misma palabra escrita y misma correcta, sumando
 * las veces. Solo respuestas cortas (hasta tres palabras), que son las que muestran un patrón.
 */
export function topConfusions(mistakes: Mistake[], limit = 8): Confusion[] {
  const pairs = new Map<string, Confusion>();
  for (const mistake of mistakes) {
    const wrote = clean(mistake.lastAnswer);
    const right = clean(mistake.expected);
    const short = (text: string) => text !== '' && text.split(/\s+/).length <= 3;
    if (mistake.lastAnswer === NO_ANSWER || !short(wrote) || !short(right) || wrote === right) {
      continue;
    }
    const key = `${wrote}→${right}`;
    const pair = pairs.get(key) ?? { wrote, right, times: 0 };
    pair.times += mistake.timesWrong;
    pairs.set(key, pair);
  }
  return [...pairs.values()].sort((a, b) => b.times - a.times).slice(0, limit);
}

/** Los fallos agrupados por tema, examen o escena; primero donde más se falla. */
export function mistakesByTopic(mistakes: Mistake[]): TopicMistakes[] {
  const topics = new Map<string, TopicMistakes>();
  for (const mistake of mistakes) {
    const key = `${mistake.source}:${mistake.topic}`;
    const topic = topics.get(key) ?? {
      source: mistake.source,
      topic: mistake.topic,
      title: mistake.topicTitle,
      times: 0,
      count: 0,
      learned: 0,
    };
    topic.times += mistake.timesWrong;
    topic.count += 1;
    topic.learned += mistake.mastered ? 1 : 0;
    topics.set(key, topic);
  }
  return [...topics.values()].sort((a, b) => b.times - a.times);
}

/** Dónde se practica lo de un tema: el tema de gramática, la prueba del examen o la escena. */
export function topicLink(source: MistakeSource, topic: string): string {
  if (source === 'GRAMMAR') return `/grammar/${topic}`;
  if (source === 'EXAM') return `/exams/${topic}`;
  return `/practice/${topic}`;
}

const WORD_TOPICS: [string, string[]][] = [
  ['do-does', ['do', 'does', "don't", "doesn't"]],
  ['past-simple-did', ['did', "didn't", 'was', 'were', "wasn't", "weren't"]],
  [
    'to-be',
    [
      'am',
      'is',
      'are',
      "isn't",
      "aren't",
      "i'm",
      "it's",
      "he's",
      "she's",
      "they're",
      "we're",
      "you're",
    ],
  ],
  ['articles', ['a', 'an', 'the']],
  ['prepositions-time-place', ['in', 'on', 'at']],
  ['this-that', ['this', 'that', 'these', 'those']],
  ['countable-uncountable', ['some', 'any', 'much', 'many']],
  [
    'pronouns-possessives',
    [
      'i',
      'me',
      'my',
      'mine',
      'he',
      'him',
      'his',
      'she',
      'her',
      'hers',
      'we',
      'us',
      'our',
      'ours',
      'they',
      'them',
      'their',
      'theirs',
      'its',
    ],
  ],
  ['have-got', ['have', 'has', "haven't", "hasn't", 'got']],
  [
    'commonly-confused-words',
    ['then', 'than', 'there', "they're", 'your', "you're", 'lose', 'loose'],
  ],
];

/**
 * El tema de gramática que explica un fallo de palabra (sobre todo del dictado), o `null`:
 * make → makes es la -s de he/she/it (do-does); play → played, el pasado; is → are, el verbo be.
 */
export function grammarTopicFor(wrote: string, right: string): string | null {
  const a = clean(wrote);
  const b = clean(right);
  if (!a || !b || a === b) return null;
  for (const [slug, words] of WORD_TOPICS) {
    if (words.includes(a) && words.includes(b)) return slug;
  }
  for (const [slug, words] of WORD_TOPICS) {
    if (words.includes(b)) return slug;
  }
  const thirdPerson = (base: string, withS: string) =>
    withS === `${base}s` ||
    withS === `${base}es` ||
    (base.endsWith('y') && withS === `${base.slice(0, -1)}ies`);
  if (thirdPerson(a, b) || thirdPerson(b, a)) return 'do-does';
  const past = (base: string, withEd: string) =>
    withEd === `${base}ed` ||
    withEd === `${base}d` ||
    (base.endsWith('y') && withEd === `${base.slice(0, -1)}ied`);
  if (past(a, b) || past(b, a)) return 'past-simple-did';
  if (b.endsWith('er') || b.endsWith('est') || b.startsWith('more ') || b.startsWith('the most ')) {
    return 'comparatives';
  }
  return null;
}

/**
 * Los temas de gramática que explican las palabras falladas de una escena, sin repetir y en el
 * orden en que salen: does → is lleva a to be; play → played, al pasado.
 */
export function grammarTopicsIn(tokens: CheckToken[]): string[] {
  const slugs = tokens
    .filter((token) => token.status === 'WRONG' || token.status === 'MISSPELLED')
    .map((token) => grammarTopicFor(token.text ?? '', token.expected ?? ''))
    .filter((slug): slug is string => slug !== null);
  return [...new Set(slugs)];
}
