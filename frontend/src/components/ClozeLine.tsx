import { type KeyboardEvent, useRef } from 'react';
import type { ClipLine, TokenStatus } from '../types/clip';
import { STYLES } from './DiffView';

type Props = {
  line: ClipLine;
  /** Para los nombres accesibles ("Part 2, word 3 of 9"). */
  lineNumber: number;
  /** Lo escrito en cada hueco. */
  words: string[];
  /** Huecos que ya tienen su pista: no se editan y el teclado se los salta. */
  locked: boolean[];
  /** Escribe `values` en los huecos a partir de `word` (varios si se pega o dicta una frase). */
  onChange: (word: number, values: string[]) => void;
  /** Al entrar en una casilla (para "Help with this word"). */
  onFocusWord: (word: number) => void;
  /** Enter en cualquier hueco. */
  onEnter: () => void;
  readOnly: boolean;
  /** Estado de cada casilla tras corregir la parte: se pinta en sus rayas y su texto. */
  statuses?: TokenStatus[];
};

/** Color de las rayas (`--slot`) y del texto de una casilla corregida. */
const STATUS_CLASS: Record<TokenStatus, string> = {
  CORRECT: '[--slot:var(--color-emerald-500)] text-emerald-700',
  MISSPELLED: '[--slot:var(--color-amber-500)] text-amber-700',
  WRONG: '[--slot:var(--color-red-500)] text-red-700',
  MISSING: '[--slot:var(--color-red-500)] text-red-700',
  EXTRA: '[--slot:var(--color-red-500)] text-red-700',
};

/** Ancho de cada casilla de letra: la letra (1ch) más el espacio hasta la siguiente. */
const LETTER_GAP = 0.6;
const CELL = 1 + LETTER_GAP;

/**
 * Una raya por letra (`_ _ _ ' _`): se dibujan con un degradado que se repite cada casilla, debajo
 * de un texto en fuente monoespaciada con espacio entre letras. Así cada letra cae sobre su raya.
 */
function letterSlots(letters: number) {
  return {
    width: `${letters * CELL}ch`,
    letterSpacing: `${LETTER_GAP}ch`,
    backgroundImage: 'linear-gradient(to right, var(--slot) 1ch, transparent 1ch)',
    backgroundSize: `${CELL}ch 2px`,
    backgroundRepeat: 'repeat-x',
    backgroundPosition: 'left bottom',
  };
}

/** Separa "(¿___'_," en lo de antes del hueco, el hueco y lo de después ("(¿", "___'_", ","). */
export function splitMask(mask: string): { before: string; blank: string; after: string } {
  const first = mask.indexOf('_');
  const last = mask.lastIndexOf('_');
  if (first === -1) {
    return { before: mask, blank: '', after: '' };
  }
  return {
    before: mask.slice(0, first),
    blank: mask.slice(first, last + 1),
    after: mask.slice(last + 1),
  };
}

/** Solo letras y números, en minúsculas: "Agree," = "agree". */
function bareWord(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

/**
 * A qué hueco va cada palabra pegada o dictada, desde `start`: a los huecos libres, en orden,
 * saltando los que ya muestran su pista. Si el texto trae también la palabra de esa pista, se da
 * por usada; si no, todo lo que viene después se correría un hueco.
 */
export function spreadWords(
  start: number,
  values: string[],
  editable: number[],
  locked: boolean[],
  words: string[],
): [number, string][] {
  const targets: [number, string][] = [];
  let next = 0;
  for (let word = start; word < locked.length && next < values.length; word++) {
    if (locked[word]) {
      if (bareWord(values[next]) === bareWord(words[word])) {
        next++;
      }
    } else if (editable.includes(word)) {
      targets.push([word, values[next++]]);
    }
  }
  return targets;
}

/**
 * Ajusta lo escrito a la forma del hueco: como mucho una letra por raya, y los apóstrofos y guiones
 * del hueco ya puestos ("thats" en `____'_` → "that's"). Así no hay que escribirlos ni se puede
 * escribir de más. Mientras se escribe (`growing`), el signo que va justo después de la última letra
 * se añade ya ("that" → "that'"); al borrar, no, para que se pueda borrar.
 */
export function fitToBlank(hole: string, typed: string, growing: boolean): string {
  const marks = new Set([...hole].filter((char) => char !== '_'));
  // Los signos se ponen solos: los que escriba el usuario (o un apóstrofo curvo) se ignoran.
  const letters = [...typed].filter(
    (char) => !marks.has(char) && !"'’-".includes(char) && char.trim(),
  );
  let fitted = '';
  let used = 0;
  for (const char of hole) {
    if (char === '_') {
      if (used === letters.length) break;
      fitted += letters[used++];
    } else if (used < letters.length || (growing && used > 0)) {
      fitted += char;
    } else {
      break;
    }
  }
  return fitted;
}

/**
 * Una frase de la escena como huecos donde se escribe directamente: una caja por palabra, del
 * tamaño de la palabra, con la puntuación alrededor. Espacio salta a la siguiente palabra y
 * Retroceso en una caja vacía vuelve a la anterior; los dos se saltan las cajas con pista.
 */
export default function ClozeLine({
  line,
  lineNumber,
  words,
  locked,
  onFocusWord,
  onChange,
  onEnter,
  readOnly,
  statuses,
}: Props) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  // Pistas que el foco acaba de saltar para llegar a la casilla `box`. Quien escribe la frase tal
  // como la oye escribe también esas palabras: se descartan en vez de correr todo un hueco.
  const skipped = useRef<{ box: number; hints: number[] } | null>(null);
  // Huecos donde se puede escribir: los que tienen letras y no muestran ya su pista.
  const editable = line.blanks.flatMap((blank, word) =>
    splitMask(blank.mask).blank !== '' && !locked[word] ? [word] : [],
  );
  const holeOf = (word: number) => splitMask(line.blanks[word].mask).blank;

  function focus(word: number | undefined) {
    if (word !== undefined) {
      inputs.current[word]?.focus();
    }
  }

  /** Pasa a la siguiente casilla libre, apuntando las pistas que se salta por el camino. */
  function moveForward(from: number) {
    const next = editable.find((word) => word > from);
    if (next !== undefined) {
      const between = Array.from({ length: next - from - 1 }, (_, offset) => from + 1 + offset);
      skipped.current = { box: next, hints: between.filter((word) => holeOf(word) !== '') };
    }
    focus(next);
  }

  /**
   * Si `value`, escrito en `box`, es la siguiente pista saltada, la da por usada. Se compara
   * también recortada al tamaño de la casilla, que es como queda escrita.
   */
  function consumeSkippedHint(box: number, value: string): boolean {
    const pending = skipped.current;
    const hint = pending?.box === box ? words[pending.hints[0]] : undefined;
    if (!pending || !hint || !value) {
      return false;
    }
    const typed = bareWord(value);
    if (typed !== bareWord(hint) && typed !== bareWord(fitToBlank(holeOf(box), hint, false))) {
      return false;
    }
    pending.hints.shift();
    return true;
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>, word: number) {
    if (event.key === ' ') {
      event.preventDefault();
      if (consumeSkippedHint(word, event.currentTarget.value)) {
        onChange(word, ['']);
      } else {
        moveForward(word);
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      onEnter();
    } else if (event.key === 'Backspace' && event.currentTarget.value === '') {
      event.preventDefault();
      focus(editable.filter((previous) => previous < word).at(-1));
    }
  }

  return (
    <p className="flex flex-wrap items-baseline gap-x-6 gap-y-4 rounded-md border border-blue-300 bg-surface p-3 font-mono text-lg">
      {line.blanks.map((blank, word) => {
        const { before, blank: hole, after } = splitMask(blank.mask);
        // Tras comprobar, cada casilla que no está bien lleva también un símbolo (≈, ✕, ∅): el
        // color solo no basta a quien no distingue el verde del rojo.
        const status = statuses?.[word];
        const marked = status !== undefined && status !== 'CORRECT';
        return (
          <span key={word} className="whitespace-nowrap text-slate-500">
            {before}
            {hole && (
              <input
                ref={(element) => {
                  inputs.current[word] = element;
                }}
                aria-label={`Part ${lineNumber}, word ${word + 1} of ${line.blanks.length}${
                  status ? `, ${STYLES[status].label.toLowerCase()}` : ''
                }`}
                aria-invalid={marked || undefined}
                className={`border-0 bg-transparent p-0 pb-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
                  statuses?.[word]
                    ? STATUS_CLASS[statuses[word]]
                    : locked[word]
                      ? 'text-slate-500 [--slot:var(--color-slate-300)]'
                      : 'text-slate-900 [--slot:var(--color-slate-400)] focus:[--slot:var(--color-blue-600)]'
                }`}
                style={letterSlots(hole.length)}
                // Solo se ven los apóstrofos en su sitio; las letras son las rayas de debajo.
                placeholder={hole.replace(/_/g, ' ')}
                autoFocus={word === 0}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                readOnly={readOnly || locked[word]}
                value={words[word]}
                onChange={(event) => {
                  // Si llegan espacios (al pegar, al dictar o en algunos teclados de móvil, que no
                  // avisan de la tecla), cada palabra va a su hueco libre, saltando las pistas.
                  const parts = event.target.value.split(/\s+/);
                  const values = parts.filter(Boolean);
                  let usedHint = false;
                  while (parts.length > 1 && consumeSkippedHint(word, values[0])) {
                    values.shift();
                    usedHint = true;
                  }
                  const targets = spreadWords(word, values, editable, locked, words);
                  const growing = event.target.value.length > words[word].length;
                  if (values.length === 0) {
                    onChange(word, ['']);
                    // Solo era la pista: el usuario sigue en esta casilla.
                    if (usedHint) return;
                  }
                  targets.forEach(([target, value]) =>
                    onChange(target, [
                      fitToBlank(
                        splitMask(line.blanks[target].mask).blank,
                        value,
                        growing || target !== word,
                      ),
                    ]),
                  );
                  if (parts.length > 1) {
                    const last = targets.at(-1)?.[0] ?? word;
                    if (editable.some((next) => next > last)) {
                      moveForward(last);
                    } else {
                      focus(last);
                    }
                  }
                }}
                // Lo que se escriba sustituye a lo que hubiera (por ejemplo, una pista).
                onFocus={(event) => {
                  event.target.select();
                  onFocusWord(word);
                }}
                onKeyDown={(event) => handleKey(event, word)}
              />
            )}
            {marked && (
              <sup aria-hidden="true" className={`ml-0.5 font-sans ${STYLES[status].color}`}>
                {STYLES[status].icon}
              </sup>
            )}
            {after}
          </span>
        );
      })}
    </p>
  );
}
