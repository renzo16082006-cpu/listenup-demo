import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import type { GrammarCheck, GrammarExercise } from '../types/grammar';
import { useExplanationLanguage } from '../hooks/useExplanationLanguage';
import { splitAtGap } from '../utils/grammar';
import { Icon } from './Icon';
import XpGain from './XpGain';

type CardProps = {
  exercise: GrammarExercise;
  number: number;
  total: number;
  /** Lo que ha contestado, o `null` si aún nada. */
  chosen: string | null;
  /** Corrección del servidor; hasta que llega, el ejercicio no está contestado. */
  result: GrammarCheck | undefined;
  checking: boolean;
  onCheck: (answer: string) => void;
  onNext: () => void;
  /** Texto del botón tras el último ejercicio. */
  lastLabel?: string;
};

const INSTRUCTIONS: Record<GrammarExercise['type'], string> = {
  CHOICE: 'Choose the right option',
  TYPE: 'Write the missing words',
  ORDER: 'Put the words in order',
  ERROR: 'Choose the wrong word',
  REWRITE: 'Rewrite the sentence',
  MATCH: 'Match the halves',
  PICK: 'Choose the correct sentence',
};

/** Hueco de las frases; con varios, la respuesta va separada por " / ". */
const GAP = '___';

const PRAISE = ['Nice!', 'Spot on!', 'Great job!', 'Exactly!', 'You got it!'];

/** Una palabra sin la puntuación de los bordes: "go." → "go". */
const bare = (word: string) => word.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '');

/**
 * Un ejercicio de gramática de cualquier tipo (elegir, escribir, ordenar palabras, encontrar el
 * error, reescribir, unir mitades o elegir la frase correcta) y, al contestarlo, la corrección con
 * su porqué. El padre lo monta de nuevo (otra `key`)
 * para cada ejercicio.
 */
export default function ExerciseCard({
  exercise,
  number,
  total,
  chosen,
  result,
  checking,
  onCheck,
  onNext,
  lastLabel = 'See my result',
}: CardProps) {
  const answered = result !== undefined;
  const language = useExplanationLanguage();
  const form = useRef<HTMLFormElement>(null);
  // Al llegar un ejercicio nuevo, el botón que se pulsó ya no existe y el foco se iría al principio
  // de la página: se trae aquí (salvo que ya esté dentro, en una casilla con autoFocus).
  useEffect(() => {
    if (!form.current?.contains(document.activeElement)) {
      form.current?.focus({ preventScroll: true });
    }
  }, []);
  const right = result?.correct === true;
  const busy = answered || checking;
  // Una frase de ánimo distinta en cada ejercicio, pero fija mientras se ve.
  const praise = PRAISE[number % PRAISE.length];
  // Lo escrito en cada hueco (TYPE) o la frase entera (REWRITE).
  const [typed, setTyped] = useState<string[]>([]);
  const gaps = exercise.type === 'TYPE' ? exercise.sentence.split(GAP).length - 1 : 1;
  const typedAnswer = Array.from({ length: gaps }, (_, index) => typed[index]?.trim() ?? '');
  const writes = exercise.type === 'TYPE' || exercise.type === 'REWRITE';
  const choose = exercise.type === 'CHOICE' || exercise.type === 'PICK';

  // Con el teclado: 1, 2, 3... eligen una opción. Sin animación: se usa muchas veces seguidas.
  useEffect(() => {
    if (!choose || busy) {
      return;
    }
    function handleKey(event: KeyboardEvent) {
      const option = exercise.options?.[Number(event.key) - 1];
      if (option && !(event.target instanceof HTMLInputElement)) {
        onCheck(option);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [exercise, choose, busy, onCheck]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (answered) {
      onNext();
    } else if (writes && typedAnswer.every(Boolean) && !checking) {
      onCheck(typedAnswer.join(' / '));
    }
  }

  return (
    <form
      ref={form}
      tabIndex={-1}
      onSubmit={handleSubmit}
      className={`flex flex-col gap-5 rounded-xl bg-surface p-5 ring-1 ring-slate-200 ${
        answered && !right ? 'animate-shake' : ''
      }`}
      aria-label={`Exercise ${number} of ${total}`}
    >
      <p className="flex items-center justify-between gap-3 text-sm">
        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-medium text-blue-800">
          {INSTRUCTIONS[exercise.type]}
        </span>
        <span className="text-slate-500 tabular-nums">
          Exercise {number} of {total}
        </span>
      </p>

      {choose && (
        <ChoiceExercise
          exercise={exercise}
          chosen={chosen}
          result={result}
          busy={busy}
          onCheck={onCheck}
        />
      )}
      {exercise.type === 'TYPE' && (
        <p className="text-xl leading-loose">
          {exercise.sentence.split(GAP).map((piece, index) => (
            <span key={index}>
              {piece}
              {index < gaps && (
                <input
                  aria-label={gaps === 1 ? 'Your answer' : `Gap ${index + 1}`}
                  className="field-input mx-1 inline-block w-44 py-1"
                  autoFocus={index === 0}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={busy}
                  value={typed[index] ?? ''}
                  onChange={(event) => {
                    const value = event.target.value;
                    setTyped((current) => Object.assign([...current], { [index]: value }));
                  }}
                />
              )}
            </span>
          ))}
        </p>
      )}
      {exercise.type === 'REWRITE' && (
        <>
          <p className="text-xl leading-relaxed">{exercise.sentence}</p>
          <input
            aria-label="Your answer"
            className="field-input w-full"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            disabled={busy}
            value={typed[0] ?? ''}
            onChange={(event) => setTyped([event.target.value])}
          />
        </>
      )}
      {exercise.type === 'MATCH' && (
        <MatchExercise exercise={exercise} result={result} busy={busy} onCheck={onCheck} />
      )}
      {exercise.type === 'ORDER' && (
        <OrderExercise words={exercise.options ?? []} busy={busy} onCheck={onCheck} />
      )}
      {exercise.type === 'ERROR' && (
        <MistakeExercise
          sentence={exercise.sentence}
          chosen={chosen}
          result={result}
          busy={busy}
          onCheck={onCheck}
        />
      )}

      {answered ? (
        <div
          aria-live="polite"
          className={`relative flex flex-col gap-1 rounded-lg p-3 text-sm ${
            right
              ? 'animate-bounce-once bg-emerald-50 text-emerald-800'
              : 'animate-pop bg-red-50 text-red-800'
          }`}
        >
          {/* Cada acierto de gramática vale 1 XP. */}
          {right && <XpGain xp={1} />}
          <p className="text-base font-semibold">
            {right
              ? praise
              : exercise.type === 'MATCH'
                ? 'Not quite. Under each wrong pair you can see the right ending.'
                : exercise.type === 'ERROR'
                  ? // La respuesta aquí es la palabra mala: "The answer is don't" parecía lo correcto.
                    `Not quite. The wrong word is “${result.answer}”.`
                  : `Not quite. The answer is “${result.answer}”${/[.!?]$/.test(result.answer) ? '' : '.'}`}
          </p>
          <p lang={language}>
            {language === 'en' ? (result.explanationEn ?? result.explanation) : result.explanation}
          </p>
        </div>
      ) : (
        writes && (
          <button
            type="submit"
            className="button button-primary self-start"
            disabled={checking || !typedAnswer.every(Boolean)}
          >
            Check
          </button>
        )
      )}

      {answered && (
        <button type="submit" className="button button-primary self-start" autoFocus>
          {number === total ? lastLabel : 'Next'}
          <Icon name="arrowRight" />
        </button>
      )}
    </form>
  );
}

function GapSentence({ sentence, children }: { sentence: string; children: ReactNode }) {
  const [before, after] = splitAtGap(sentence);
  return (
    <p className="text-xl leading-relaxed">
      {before}
      {children}
      {after}
    </p>
  );
}

type ChoiceProps = {
  exercise: GrammarExercise;
  chosen: string | null;
  result: GrammarCheck | undefined;
  busy: boolean;
  onCheck: (answer: string) => void;
};

/** Elegir una opción: tras contestar, la buena se pone en verde y la elegida mal, en rojo. */
function ChoiceExercise({ exercise, chosen, result, busy, onCheck }: ChoiceProps) {
  function optionClass(option: string) {
    if (!result) return 'hover:border-blue-400 hover:bg-blue-50';
    if (option === result.answer) return 'border-emerald-500 bg-emerald-50 text-emerald-800';
    if (option === chosen) return 'border-red-400 bg-red-50 text-red-800 line-through';
    return 'opacity-50';
  }

  return (
    <>
      {exercise.type === 'PICK' ? (
        <p className="text-slate-600">{exercise.sentence}</p>
      ) : (
        <GapSentence sentence={exercise.sentence}>
          <span
            className={`mx-1 rounded px-1 font-semibold ${
              result ? (result.correct ? 'text-emerald-700' : 'text-red-700') : 'text-blue-800'
            }`}
          >
            {chosen ?? '_____'}
          </span>
        </GapSentence>
      )}
      <div
        className={`grid gap-2 ${exercise.type === 'PICK' ? 'text-lg' : 'sm:grid-cols-3'}`}
        role="group"
        aria-label="Options"
      >
        {exercise.options?.map((option, index) => (
          <button
            key={option}
            type="button"
            className={`flex items-center gap-3 rounded-lg border-2 border-slate-200 bg-surface px-3 py-2.5 text-left font-medium transition-[background-color,border-color,transform] duration-150 ease-(--ease-out) active:scale-[0.97] disabled:cursor-default ${optionClass(option)}`}
            disabled={busy}
            onClick={() => onCheck(option)}
          >
            <span
              aria-hidden="true"
              className="hidden size-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs text-slate-500 sm:flex"
            >
              {index + 1}
            </span>
            {option}
          </button>
        ))}
      </div>
    </>
  );
}

type OrderProps = { words: string[]; busy: boolean; onCheck: (answer: string) => void };

/** Ordenar palabras: se tocan para ponerlas en la frase y se tocan otra vez para quitarlas. */
function OrderExercise({ words, busy, onCheck }: OrderProps) {
  // Posiciones de `words` ya colocadas, en el orden elegido.
  const [placed, setPlaced] = useState<number[]>([]);
  const area = useRef<HTMLDivElement>(null);
  // La palabra pulsada desaparece de su sitio: el foco pasa a la siguiente libre (o a "Check").
  useEffect(() => {
    if (area.current && !area.current.contains(document.activeElement)) {
      area.current
        .querySelector<HTMLButtonElement>(
          '[aria-label="Words"] button:not(:disabled), button.button-primary:not(:disabled)',
        )
        ?.focus();
    }
  }, [placed]);
  const sentence = placed.map((index) => words[index]).join(' ');
  const complete = placed.length === words.length;

  return (
    <div ref={area} className="contents">
      <div
        aria-label="Your sentence"
        className="flex min-h-14 flex-wrap items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 p-2 text-lg"
      >
        {placed.length === 0 && (
          <span className="px-1 text-sm text-slate-500">
            Choose the words below in the right order
          </span>
        )}
        {placed.map((index) => (
          <button
            key={index}
            type="button"
            disabled={busy}
            onClick={() => setPlaced((current) => current.filter((item) => item !== index))}
            className="animate-pop rounded-md bg-blue-600 px-2.5 py-1 font-medium text-white active:scale-[0.97]"
          >
            {words[index]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Words">
        {words.map((word, index) =>
          placed.includes(index) ? (
            // Hueco del mismo ancho: las demás palabras no se mueven al elegir una.
            <span
              key={index}
              aria-hidden="true"
              className="rounded-md border-2 border-dashed border-slate-200 px-2.5 py-1 text-lg text-transparent"
            >
              {word}
            </span>
          ) : (
            <button
              key={index}
              type="button"
              disabled={busy}
              onClick={() => setPlaced((current) => [...current, index])}
              className="rounded-md border-2 border-slate-300 bg-surface px-2.5 py-1 text-lg font-medium transition-[background-color,transform] duration-150 hover:bg-slate-100 active:scale-[0.97]"
            >
              {word}
            </button>
          ),
        )}
      </div>
      {!busy && (
        <div className="flex gap-2">
          <button
            type="button"
            className="button button-primary"
            disabled={!complete}
            onClick={() => onCheck(sentence)}
          >
            Check
          </button>
          <button
            type="button"
            className="button"
            disabled={placed.length === 0}
            onClick={() => setPlaced([])}
          >
            Start again
          </button>
        </div>
      )}
    </div>
  );
}

type MistakeProps = {
  sentence: string;
  chosen: string | null;
  result: GrammarCheck | undefined;
  busy: boolean;
  onCheck: (answer: string) => void;
};

/** Encontrar el error: cada palabra de la frase es un botón; la que se toca es la respuesta. */
function MistakeExercise({ sentence, chosen, result, busy, onCheck }: MistakeProps) {
  const words = sentence.split(/\s+/);

  function wordClass(word: string) {
    if (!result) return 'hover:bg-amber-100 hover:decoration-amber-500';
    if (bare(word).toLowerCase() === result.answer.toLowerCase()) {
      return 'bg-red-50 text-red-700 line-through decoration-red-500';
    }
    if (bare(word) === chosen) return 'bg-slate-100';
    return '';
  }

  return (
    <p className="flex flex-wrap gap-x-1 gap-y-2 text-xl" role="group" aria-label="Sentence">
      {words.map((word, index) => (
        <button
          key={index}
          type="button"
          disabled={busy}
          onClick={() => onCheck(bare(word))}
          className={`rounded px-1 underline decoration-2 underline-offset-4 transition-colors duration-150 disabled:cursor-default ${
            // Sin corregir, el subrayado es invisible; corregido, el tachado de la palabra mala se ve.
            result ? '' : 'decoration-transparent'
          } ${wordClass(word)}`}
        >
          {word}
        </button>
      ))}
    </p>
  );
}

type MatchProps = {
  exercise: GrammarExercise;
  result: GrammarCheck | undefined;
  busy: boolean;
  onCheck: (answer: string) => void;
};

/**
 * Unir mitades: junto a cada principio se elige su final. Al corregir, cada pareja sale en verde
 * o en rojo con el final bueno.
 */
function MatchExercise({ exercise, result, busy, onCheck }: MatchProps) {
  const beginnings = exercise.options ?? [];
  const endings = exercise.matches ?? [];
  const [picked, setPicked] = useState<string[]>([]);
  const right = result?.answer.split('|').map((ending) => ending.trim());
  const complete = beginnings.every((_, index) => picked[index]);

  return (
    <>
      <p className="text-slate-600">{exercise.sentence}</p>
      <ol className="flex flex-col gap-3">
        {beginnings.map((beginning, index) => {
          const wrong = right && picked[index] !== right[index];
          return (
            <li
              key={beginning}
              className={`flex flex-col gap-1.5 rounded-lg p-2 sm:flex-row sm:items-center sm:gap-3 ${
                right ? (wrong ? 'bg-red-50' : 'bg-emerald-50') : ''
              }`}
            >
              <span className="text-lg font-medium sm:w-40 sm:shrink-0">
                {right && (
                  <span
                    aria-hidden="true"
                    className={`mr-1.5 ${wrong ? 'text-red-700' : 'text-emerald-700'}`}
                  >
                    <Icon name={wrong ? 'x' : 'check'} className="size-4" />
                  </span>
                )}
                {beginning}
                {right && <span className="sr-only">{wrong ? ' (wrong)' : ' (right)'}</span>}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <select
                  aria-label={`Ending for “${beginning}”`}
                  className="field-input min-w-0"
                  disabled={busy}
                  value={picked[index] ?? ''}
                  onChange={(event) => {
                    const value = event.target.value;
                    setPicked((current) => Object.assign([...current], { [index]: value }));
                  }}
                >
                  <option value="" disabled>
                    Choose…
                  </option>
                  {endings.map((ending) => (
                    <option key={ending} value={ending}>
                      {ending}
                    </option>
                  ))}
                </select>
                {wrong && (
                  <span className="inline-flex items-center gap-1 text-sm text-emerald-800">
                    <Icon name="arrowRight" /> {right[index]}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      {!busy && (
        <button
          type="button"
          className="button button-primary self-start"
          disabled={!complete}
          onClick={() => onCheck(beginnings.map((_, index) => picked[index]).join(' | '))}
        >
          Check
        </button>
      )}
    </>
  );
}
