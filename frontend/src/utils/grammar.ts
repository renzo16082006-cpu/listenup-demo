import type {
  Difficulty,
  GrammarLevelSummary,
  GrammarStepSummary,
  GrammarTopicSummary,
} from '../types/grammar';

/** Separa la frase en lo que va antes y después del hueco `___`. */
export function splitAtGap(sentence: string): [string, string] {
  const index = sentence.indexOf('___');
  return [sentence.slice(0, index), sentence.slice(index + 3)];
}

/** Agrupa los temas por bloque, en el orden en que llegan del servidor (de más fácil a más difícil). */
export function groupTopics(topics: GrammarTopicSummary[]): [string, GrammarTopicSummary[]][] {
  const groups = new Map<string, GrammarTopicSummary[]>();
  for (const topic of topics) {
    groups.set(topic.group, [...(groups.get(topic.group) ?? []), topic]);
  }
  return [...groups];
}

export const LEVEL_NAMES: Record<Difficulty, string> = {
  EASY: 'Easy',
  MEDIUM: 'Medium',
  HARD: 'Hard',
};

/** Nota mínima (sobre 1) para aprobar un paso: 8 de 10. */
export const STEP_PASS = 0.8;

/** Tres estrellas desde el 90 %, dos desde el aprobado (80 %) y una desde el 50 %. */
export function starCount(share: number): number {
  return share >= 0.9 ? 3 : share >= STEP_PASS ? 2 : share >= 0.5 ? 1 : 0;
}

/** Si el paso está aprobado (su mejor nota llega al 80 %). */
export function stepPassed(step: GrammarStepSummary): boolean {
  return step.bestCorrect !== null && !!step.total && step.bestCorrect >= STEP_PASS * step.total;
}

/** Pasos aprobados del nivel. */
export function passedSteps(level: GrammarLevelSummary): number {
  return level.steps.filter(stepPassed).length;
}

/** Nivel completo: todos sus pasos aprobados. */
export function levelDone(level: GrammarLevelSummary): boolean {
  return passedSteps(level) === level.steps.length;
}

/** Estrellas de un nivel: 3 con todos los pasos aprobados, en proporción con menos. */
export function levelStars(level: GrammarLevelSummary): number {
  return Math.floor((3 * passedSteps(level)) / Math.max(1, level.steps.length));
}

/** Easy siempre está abierto; los demás, con todos los pasos del anterior aprobados. */
export function isUnlocked(levels: GrammarLevelSummary[], position: number): boolean {
  return position === 0 || levelDone(levels[position - 1]);
}

/** El primer paso de un nivel abierto siempre; los demás, con el anterior aprobado. */
export function stepUnlocked(level: GrammarLevelSummary, step: number): boolean {
  return step === 0 || stepPassed(level.steps[step - 1]);
}

/** El paso que toca: el primero sin aprobar (o el último, si están todos). */
export function nextStep(level: GrammarLevelSummary): number {
  const position = level.steps.findIndex((step) => !stepPassed(step));
  return position === -1 ? level.steps.length - 1 : position;
}

/** Si ya ha hecho alguna ronda del tema, de cualquier nivel. */
export function started(topic: GrammarTopicSummary): boolean {
  return topic.levels.some((level) => level.steps.some((step) => step.bestCorrect !== null));
}

const mastered = levelDone;

/** El nivel con el que se abre un tema: el primero abierto que aún no domina (o Hard). */
export function suggestedLevel(levels: GrammarLevelSummary[]): Difficulty {
  const position = levels.findIndex(
    (level, index) => isUnlocked(levels, index) && !mastered(level),
  );
  return levels[position === -1 ? levels.length - 1 : position].level;
}

/**
 * Tema que se sugiere hoy: primero se recorre todo el temario en Easy (de más fácil a más
 * difícil), luego en Medium y luego en Hard; sale el primero que no tiene ese nivel completo.
 * `undefined` si todos están dominados en Hard.
 */
export function nextGrammarTopic(topics: GrammarTopicSummary[]): GrammarTopicSummary | undefined {
  const levelCount = topics[0]?.levels.length ?? 0;
  for (let position = 0; position < levelCount; position++) {
    const topic = topics.find((each) => !mastered(each.levels[position]));
    if (topic) return topic;
  }
  return undefined;
}

/**
 * Un trozo de texto de una regla: normal, resaltado (**así** en el JSON) o una forma incorrecta
 * que se enseña tachada (~~así~~).
 */
export type RulePiece = { text: string; style: 'plain' | 'strong' | 'wrong' };

/**
 * Una regla de la teoría tal como viene del servidor: "Forma: explicación || Ejemplo 1 || Ejemplo 2".
 * La forma (lo de antes de los dos puntos) solo cuenta si es corta: si no, es una frase normal.
 */
export type ParsedRule = { title: string | null; text: RulePiece[]; examples: RulePiece[][] };

/** Separa el texto en trozos normales, resaltados (**así**) y tachados (~~así~~). */
export function richText(text: string): RulePiece[] {
  return text
    .split(/(\*\*.+?\*\*|~~.+?~~)/)
    .filter((piece) => piece !== '')
    .map((piece) =>
      piece.startsWith('**')
        ? { text: piece.slice(2, -2), style: 'strong' as const }
        : piece.startsWith('~~')
          ? { text: piece.slice(2, -2), style: 'wrong' as const }
          : { text: piece, style: 'plain' as const },
    );
}

export function parseRule(rule: string): ParsedRule {
  const [body, ...examples] = rule.split('||').map((part) => part.trim());
  const split = body.indexOf(': ');
  const hasTitle = split > 0 && split <= 40;
  return {
    title: hasTitle ? body.slice(0, split).replace(/\*\*/g, '') : null,
    text: richText(hasTitle ? body.slice(split + 2) : body),
    examples: examples.filter(Boolean).map(richText),
  };
}
