import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Layout from '../components/Layout';
import { recordSoundRight } from '../api/progress';
import { useExplanationLanguage } from '../hooks/useExplanationLanguage';
import { ListenButton, playWord } from '../components/WordPronunciation';
import { type EnglishSound, SOUNDS } from '../data/sounds';
import { Icon } from '../components/Icon';

const GROUPS = [
  { kind: 'vowel', title: 'Vowels', dot: 'bg-blue-500' },
  { kind: 'diphthong', title: 'Diphthongs', dot: 'bg-violet-500' },
  { kind: 'consonant', title: 'Consonants', dot: 'bg-emerald-500' },
] as const;

const DOTS = Object.fromEntries(GROUPS.map((group) => [group.kind, group.dot])) as Record<
  Kind,
  string
>;

/** Ancho mínimo de un ladrillo, en px: con él se calcula cuántos caben por fila. */
const BRICK_MIN = 180;

/**
 * Las filas de la pared: una fila con `perRow` ladrillos y la siguiente con uno menos (que va
 * desplazada medio ladrillo, con un medio ladrillo vacío en cada punta), como en una pared real.
 */
export function brickRows<T>(items: T[], perRow: number): T[][] {
  const rows: T[][] = [];
  for (let start = 0, row = 0; start < items.length; row++) {
    const size = row % 2 === 0 ? perRow : Math.max(1, perRow - 1);
    rows.push(items.slice(start, start + size));
    start += size;
  }
  return rows;
}

const reducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;

type Kind = (typeof GROUPS)[number]['kind'];

const ALL_KINDS: Kind[] = GROUPS.map((group) => group.kind);

/**
 * Lo que se ve tras pulsar un tipo: si se veía todo, solo ese; si no, se suma o se quita (sin
 * quedarse nunca sin ninguno).
 */
export function toggleKind(shown: Kind[], kind: Kind): Kind[] {
  if (shown.length === ALL_KINDS.length) return [kind];
  if (!shown.includes(kind)) return ALL_KINDS.filter((k) => shown.includes(k) || k === kind);
  return shown.length === 1 ? ALL_KINDS : shown.filter((k) => k !== kind);
}

/**
 * Página `/sounds`: los 44 sonidos del inglés, como tarjetas pequeñas. Al
 * abrir una se ve cómo se hace, el error típico, ejemplos para escuchar y un ejercicio de pares
 * ("¿has oído ship o sheep?").
 */
export default function Sounds() {
  const language = useExplanationLanguage();
  const [shown, setShown] = useState<Kind[]>(ALL_KINDS);
  const cards = useRef(new Map<string, HTMLLIElement>());
  // Cuántos ladrillos caben por fila según el ancho de la pared.
  const wall = useRef<HTMLDivElement>(null);
  const [perRow, setPerRow] = useState(() =>
    Math.max(2, Math.floor((typeof window === 'undefined' ? 1200 : window.innerWidth) / BRICK_MIN)),
  );
  useEffect(() => {
    const element = wall.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) =>
      setPerRow(Math.max(2, Math.floor(entry.contentRect.width / BRICK_MIN))),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // Dónde estaba cada tarjeta antes de filtrar, para deslizarla luego hasta su sitio nuevo.
  const before = useRef<Map<string, DOMRect> | null>(null);

  const filter = (next: Kind[]) => {
    before.current = new Map(
      [...cards.current].map(([id, card]) => [id, card.getBoundingClientRect()]),
    );
    setShown(next);
  };

  // Animación FLIP: cada tarjeta que sigue se dibuja donde estaba y se desliza a su sitio nuevo;
  // las que aparecen entran creciendo.
  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    if (!old || reducedMotion()) return;
    cards.current.forEach((card, id) => {
      const from = old.get(id);
      if (!from) {
        card.animate?.(
          [
            { opacity: 0, transform: 'scale(0.9)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 250,
            easing: 'ease-out',
          },
        );
        return;
      }
      const to = card.getBoundingClientRect();
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      if (dx || dy) {
        card.animate?.([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
          duration: 350,
          easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        });
      }
    });
  }, [shown]);
  const [openId, setOpenId] = useState<string | null>(null);
  // En el orden de los grupos, para que "Next" en la ventana siga el mismo orden que la rejilla.
  const sounds = ALL_KINDS.filter((kind) => shown.includes(kind)).flatMap((kind) =>
    SOUNDS.filter((sound) => sound.kind === kind),
  );
  const openIndex = sounds.findIndex((sound) => sound.id === openId);
  // Estable para que la ventana no vuelva a enfocar "Close" cada vez que se pinta la página.
  const close = useCallback(() => setOpenId(null), []);

  return (
    <Layout wide="full">
      {/* El título, el texto y los filtros van centrados; la pared, de lado a lado. */}
      <div className="mx-auto max-w-3xl text-center">
        <h1>Sounds</h1>
        <p className="text-slate-600">
          All 44 sounds of English: vowels, diphthongs and consonants, with the usual trap for
          Spanish speakers. Open a card, listen to the examples (real people, not a synthetic voice)
          and train your ear with word pairs.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Type of sound">
        <button
          type="button"
          aria-pressed={shown.length === ALL_KINDS.length}
          className={`button ${shown.length === ALL_KINDS.length ? 'button-primary' : ''}`}
          onClick={() => filter(ALL_KINDS)}
        >
          All <span className="text-xs opacity-75 tabular-nums">{SOUNDS.length}</span>
        </button>
        {GROUPS.map((group) => {
          const on = shown.length < ALL_KINDS.length && shown.includes(group.kind);
          return (
            <button
              key={group.kind}
              type="button"
              aria-pressed={on}
              className={`button ${on ? 'button-primary' : ''}`}
              onClick={() => filter(toggleKind(shown, group.kind))}
            >
              <span aria-hidden="true" className={`size-2.5 rounded-full ${group.dot}`} />
              {group.title}{' '}
              <span className="text-xs opacity-75 tabular-nums">
                {SOUNDS.filter((sound) => sound.kind === group.kind).length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Una pared de ladrillos de lado a lado: cada fila desplazada medio ladrillo. Al filtrar, los
          que quedan se deslizan a su sitio nuevo. */}
      <div ref={wall} className="flex flex-col gap-1.5">
        {brickRows(sounds, perRow).map((row, index) => {
          const offset = index % 2 === 1;
          const half = <div aria-hidden="true" className="flex-[0.5] rounded-md bg-slate-100" />;
          return (
            <div key={index} className="flex gap-1.5">
              {offset && half}
              <ul
                className="flex flex-1 gap-1.5"
                style={{ flexGrow: offset ? perRow - 1 : perRow }}
              >
                {row.map((sound) => (
                  <li
                    key={sound.id}
                    className="min-w-0 flex-1"
                    ref={(card) => {
                      if (card) cards.current.set(sound.id, card);
                      else cards.current.delete(sound.id);
                    }}
                  >
                    <button
                      type="button"
                      className="relative flex h-24 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md border border-slate-200 bg-surface px-3 text-center transition-[border-color,box-shadow] duration-200 hover:border-blue-300 hover:shadow-md"
                      onClick={() => setOpenId(sound.id)}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute top-2 left-2 size-2 rounded-full ${DOTS[sound.kind]}`}
                      />
                      <span className="font-serif text-2xl text-blue-800">/{sound.symbol}/</span>
                      <span className="truncate text-sm font-medium" lang={language}>
                        {language === 'en' ? sound.en.name : sound.name}
                      </span>
                      <span className="text-xs text-slate-500">
                        {sound.examples.slice(0, 2).join(', ')}
                      </span>
                    </button>
                  </li>
                ))}
                {/* La última fila, si no se llena, con ladrillos vacíos para que la pared siga recta. */}
                {Array.from({ length: (offset ? perRow - 1 : perRow) - row.length }, (_, k) => (
                  <li
                    key={`empty-${k}`}
                    aria-hidden="true"
                    className="flex-1 rounded-md bg-slate-100"
                  />
                ))}
              </ul>
              {offset && half}
            </div>
          );
        })}
      </div>

      <p className="text-xs text-slate-500">
        Recordings by real people from Wikimedia Commons, through Wiktionary.
      </p>

      {openIndex >= 0 && (
        <SoundDialog
          key={sounds[openIndex].id}
          sound={sounds[openIndex]}
          onClose={close}
          onPrevious={openIndex > 0 ? () => setOpenId(sounds[openIndex - 1].id) : undefined}
          onNext={
            openIndex < sounds.length - 1 ? () => setOpenId(sounds[openIndex + 1].id) : undefined
          }
        />
      )}
    </Layout>
  );
}

type DialogProps = {
  sound: EnglishSound;
  onClose: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
};

/** Ventana encima de la página con todo lo de un sonido. Se cierra con Esc o tocando fuera. */
function SoundDialog({ sound, onClose, onPrevious, onNext }: DialogProps) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const language = useExplanationLanguage();
  const dialog = useRef<HTMLDivElement>(null);

  // Al abrir, el foco va a "Close"; al cerrar, vuelve a la tarjeta que abrió la ventana.
  useEffect(() => {
    const opener = document.activeElement;
    closeButton.current?.focus();
    return () => {
      if (opener instanceof HTMLElement) {
        opener.focus();
      }
    };
  }, []);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'Tab' && dialog.current) {
        // El Tab da vueltas dentro de la ventana: no se escapa a la página de detrás.
        const focusable = [
          ...dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]'),
        ];
        const first = focusable[0];
        const last = focusable.at(-1);
        const inside = dialog.current.contains(document.activeElement);
        if (event.shiftKey && (document.activeElement === first || !inside)) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
          event.preventDefault();
          first?.focus();
        }
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  // En un portal, directamente en <body>: así ningún transform de la página (la animación de
  // entrada de <main>) puede cambiar dónde se coloca una ventana position: fixed.
  return createPortal(
    <div
      className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sound-title"
        className="animate-fade-up flex max-h-[90vh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-xl border border-slate-200 bg-surface p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="sound-title" className="flex items-baseline gap-3">
            <span className="font-serif text-3xl text-blue-800">/{sound.symbol}/</span>
            <span className="text-lg font-semibold" lang={language}>
              {language === 'en' ? sound.en.name : sound.name}
            </span>
          </h2>
          <button ref={closeButton} type="button" className="button" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="flex flex-col gap-2 text-sm" lang={language}>
          <p>
            <span className="font-semibold">
              {language === 'en' ? 'How to make it: ' : 'Cómo se hace: '}
            </span>
            {language === 'en' ? sound.en.how : sound.how}
          </p>
          <p>
            <span className="font-semibold">
              {language === 'en' ? 'Common mistake: ' : 'Error típico: '}
            </span>
            {language === 'en' ? sound.en.trap : sound.trap}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-700">Examples</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {sound.examples.map((word) => (
              <ListenButton key={word} word={word} />
            ))}
          </div>
        </div>

        {sound.pairs.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-slate-700">
              Word pairs (only this sound changes)
            </h3>
            <ul className="mt-2 flex flex-wrap gap-3">
              {sound.pairs.map(([first, second]) => (
                <li key={first + second} className="flex items-center gap-1">
                  <ListenButton word={first} />
                  <span className="text-slate-400" aria-hidden="true">
                    /
                  </span>
                  <ListenButton word={second} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {sound.pairs.length > 0 && <PairQuiz pairs={sound.pairs} />}

        <div className="flex justify-between gap-2 border-t border-slate-200 pt-3">
          <button type="button" className="button" disabled={!onPrevious} onClick={onPrevious}>
            <Icon name="arrowLeft" /> Previous
          </button>
          <button type="button" className="button" disabled={!onNext} onClick={onNext}>
            Next <Icon name="arrowRight" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

type Question = { pair: [string, string]; answer: string };

function randomQuestion(pairs: [string, string][]): Question {
  const pair = pairs[Math.floor(Math.random() * pairs.length)];
  return { pair, answer: pair[Math.floor(Math.random() * 2)] };
}

/** Suena una palabra de un par y hay que decir cuál era: entrena el oído para ese sonido. */
export function PairQuiz({ pairs }: { pairs: [string, string][] }) {
  const queryClient = useQueryClient();
  const [question, setQuestion] = useState<Question | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [failed, setFailed] = useState(false);

  async function say(word: string) {
    try {
      setFailed(!(await playWord(queryClient, word)));
    } catch {
      setFailed(true);
    }
  }

  function next() {
    const nextQuestion = randomQuestion(pairs);
    setQuestion(nextQuestion);
    setPicked(null);
    say(nextQuestion.answer);
  }

  function pick(word: string) {
    if (!question || picked) {
      return;
    }
    setPicked(word);
    if (word === question.answer) {
      // Solo es XP: si falla, el juego sigue igual.
      recordSoundRight().catch(() => {});
    }
    setScore((current) => ({
      right: current.right + (word === question.answer ? 1 : 0),
      total: current.total + 1,
    }));
  }

  return (
    <div className="flex flex-col gap-2 rounded-md border border-blue-100 bg-blue-50 p-3">
      <h3 className="text-sm font-semibold">Train your ear: which word do you hear?</h3>
      {!question ? (
        <button type="button" className="button button-primary self-start" onClick={next}>
          Start
        </button>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="button" onClick={() => say(question.answer)}>
              Play again
            </button>
            {question.pair.map((word) => {
              // Tras contestar: la buena en verde con ✓ y la elegida mal en rojo con ✕ (no grises).
              const isAnswer = picked !== null && word === question.answer;
              const isWrongPick = picked === word && word !== question.answer;
              return (
                <button
                  key={word}
                  type="button"
                  className={`button ${
                    isAnswer
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 disabled:opacity-100'
                      : isWrongPick
                        ? 'border-red-400 bg-red-50 text-red-800 disabled:opacity-100'
                        : ''
                  }`}
                  aria-pressed={picked === word}
                  disabled={picked !== null}
                  onClick={() => pick(word)}
                >
                  {isAnswer && <Icon name="check" />}
                  {isWrongPick && <Icon name="x" />}
                  {word}
                </button>
              );
            })}
          </div>
          {failed && (
            <p role="alert" className="text-sm text-red-800">
              The recording could not be played. Try the next one.
            </p>
          )}
          {picked && (
            <p aria-live="polite" className="text-sm">
              <span
                className={`font-semibold ${
                  picked === question.answer ? 'text-emerald-800' : 'text-red-800'
                }`}
              >
                {picked === question.answer
                  ? 'Correct!'
                  : `Not quite: it was “${question.answer}”.`}
              </span>{' '}
              <span className="text-slate-600">
                {score.right}/{score.total} right
              </span>
            </p>
          )}
          {picked && (
            <button type="button" className="button button-primary self-start" onClick={next}>
              Next word
            </button>
          )}
        </>
      )}
    </div>
  );
}
