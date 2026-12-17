import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchDueWords, fetchVocabulary, reviewWord } from '../api/vocabulary';
import AddWordForm from '../components/AddWordForm';
import DailyWords from '../components/DailyWords';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import { ListenButton } from '../components/WordPronunciation';
import Layout from '../components/Layout';
import type { VocabularyEntry } from '../types/user';
import { BOXES, deckSummary, matchesAnswer, randomCards } from '../utils/cards';
import { splitAroundWord } from '../utils/vocabulary';
import { Icon } from '../components/Icon';

/** Tarjetas de una ronda de "Practice anyway". */
const EXTRA_CARDS = 10;

/**
 * Cómo se repasa: al revés (se ve el español y hay que recordar la palabra inglesa) y escribiendo
 * la respuesta en vez de solo girar la tarjeta.
 */
type Options = { reverse: boolean; typing: boolean };

type Session = { cards: VocabularyEntry[]; extra: boolean; options: Options };

/** Las opciones se recuerdan en este navegador (si se puede: en modo privado puede fallar). */
const OPTIONS_KEY = 'listenup-card-options';

function loadOptions(): Options {
  try {
    const saved = JSON.parse(localStorage.getItem(OPTIONS_KEY) ?? '{}');
    return { reverse: saved.reverse === true, typing: saved.typing === true };
  } catch {
    return { reverse: false, typing: false };
  }
}

function saveOptions(options: Options) {
  try {
    localStorage.setItem(OPTIONS_KEY, JSON.stringify(options));
  } catch {
    // Sin almacenamiento se usan igual; solo no se recuerdan.
  }
}

/**
 * Página `/cards`: la baraja de "My words". Primero se ve cómo va (las que tocan hoy, cuántas hay
 * en cada caja y cuántas vuelven los próximos días); al empezar, las tarjetas de una en una. Las
 * que se saben vuelven más tarde (1, 3, 7 y 14 días); las que no, mañana. "Practice anyway"
 * repasa unas al azar sin cambiar sus fechas.
 */
export default function Flashcards() {
  const [session, setSession] = useState<Session | null>(null);
  return (
    <Layout>
      {session ? (
        <CardSession session={session} onDone={() => setSession(null)} />
      ) : (
        <Deck onStart={setSession} />
      )}
    </Layout>
  );
}

function Deck({ onStart }: { onStart: (session: Session) => void }) {
  // Las que tocan hoy las decide el servidor; el resto del resumen sale de la lista entera.
  const due = useQuery({ queryKey: ['vocabulary', 'due'], queryFn: fetchDueWords });
  const words = useQuery({ queryKey: ['vocabulary'], queryFn: fetchVocabulary });
  const dueCount = due.data?.length ?? 0;
  const summary = words.data && deckSummary(words.data);
  const empty = words.data?.length === 0;
  const [options, setOptions] = useState(loadOptions);

  function toggle(option: keyof Options) {
    const next = { ...options, [option]: !options[option] };
    setOptions(next);
    saveOptions(next);
  }

  return (
    <>
      <header className="text-center">
        <h1>Cards</h1>
        <p className="text-slate-600">
          Your words from{' '}
          <Link to="/vocabulary" className="underline">
            My words
          </Link>
          , a few minutes a day. The ones you know come back later; the ones you miss, tomorrow.
        </p>
      </header>

      {(due.isPending || words.isPending) && <p role="status">Loading your cards…</p>}
      <ErrorMessage error={due.error ?? words.error} />

      {due.data && words.data && (
        <section className="flex flex-col items-center gap-4 rounded-2xl bg-blue-600 p-8 text-center text-white shadow-lg shadow-blue-900/20">
          <p className="font-display text-7xl font-semibold tabular-nums">{dueCount}</p>
          <p className="text-lg text-white/85">
            {dueCount === 1 ? 'card to review today' : 'cards to review today'}
          </p>
          {dueCount > 0 && (
            <button
              type="button"
              className="button bg-white px-8 py-3 text-base font-semibold text-[#1e40af] hover:bg-white/90"
              onClick={() => onStart({ cards: due.data, extra: false, options })}
            >
              Start
            </button>
          )}
          {dueCount === 0 && !empty && (
            <div className="flex flex-col items-center gap-2">
              <p className="text-white/85">You&apos;re up to date. Want a quick extra round?</p>
              <button
                type="button"
                className="button bg-white px-6 py-2.5 text-base font-semibold text-[#1e40af] hover:bg-white/90"
                onClick={() =>
                  onStart({ cards: randomCards(words.data, EXTRA_CARDS), extra: true, options })
                }
              >
                Practice anyway
              </button>
            </div>
          )}
          {!empty && (
            <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="How">
              <OptionToggle on={options.reverse} onToggle={() => toggle('reverse')}>
                Spanish <Icon name="arrowRight" className="size-3.5" />
                <span className="sr-only">to</span> English
              </OptionToggle>
              <OptionToggle on={options.typing} onToggle={() => toggle('typing')}>
                Type the answer
              </OptionToggle>
            </div>
          )}
        </section>
      )}

      {summary && !empty && (
        <div className="grid gap-6 sm:grid-cols-2">
          <BoxShelf perBox={summary.perBox} />
          <Upcoming days={summary.upcoming} />
        </div>
      )}

      {empty && (
        <EmptyState
          icon="cards"
          title="No cards yet"
          action={
            <a href="#add-word" className="button button-primary">
              Add a word
            </a>
          }
        >
          Your deck is empty. Add some of today&apos;s words below or save words while you practice
          a scene.
        </EmptyState>
      )}

      {/* Siempre a mano: así se pueden añadir varias seguidas y la baraja crece. */}
      {words.data && <AddWordForm />}
      {words.data && <DailyWords />}
    </>
  );
}

type ToggleProps = { on: boolean; onToggle: () => void; children: ReactNode };

/** Una opción de la sesión, encendida o apagada, sobre el fondo azul. */
function OptionToggle({ on, onToggle, children }: ToggleProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onToggle}
      className={`rounded-full px-3 py-1 text-sm font-medium ring-1 transition-colors duration-150 ${
        on ? 'bg-white text-[#1e40af] ring-white' : 'text-white/85 ring-white/40 hover:bg-white/10'
      }`}
    >
      {on && <Icon name="check" className="mr-1 size-4" />}
      {children}
    </button>
  );
}

/** Las 5 cajas como una estantería: cuántas palabras hay en cada una, de nueva a aprendida. */
function BoxShelf({ perBox }: { perBox: number[] }) {
  const most = Math.max(1, ...perBox);
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-surface p-5 ring-1 ring-slate-200">
      <h2 className="text-center font-semibold">Your boxes</h2>
      <ol className="grid h-36 grid-cols-5 items-end gap-2" aria-label="Words in each box">
        {BOXES.map(({ box, label }, index) => (
          <li
            key={box}
            className="flex h-full flex-col items-center justify-end gap-1"
            aria-label={`${label}: ${perBox[index]}`}
          >
            <span className="text-sm font-semibold tabular-nums">{perBox[index]}</span>
            <span
              aria-hidden="true"
              className={`w-full rounded-t-md ${box === 5 ? 'bg-emerald-500' : 'bg-blue-500'}`}
              style={{
                height: `${Math.max(4, (perBox[index] / most) * 100)}%`,
                // Más intenso cuanto más aprendida está la palabra.
                opacity: 0.35 + box * 0.13,
              }}
            />
          </li>
        ))}
      </ol>
      <ol className="grid grid-cols-5 gap-2 text-center text-xs text-slate-600" aria-hidden="true">
        {BOXES.map(({ box, label }) => (
          <li key={box}>{label}</li>
        ))}
      </ol>
      <p className="text-xs text-slate-500">
        Every time you know a word it moves one box to the right. Miss it and it goes back to the
        first one.
      </p>
    </section>
  );
}

/** Cuántas tarjetas vuelven cada uno de los próximos 7 días. */
function Upcoming({ days }: { days: { date: Date; count: number }[] }) {
  const format = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric' });
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-surface p-5 ring-1 ring-slate-200">
      <h2 className="text-center font-semibold">Coming up</h2>
      <ul className="flex flex-col gap-1.5 text-sm">
        {days.map(({ date, count }, index) => (
          <li key={date.toISOString()} className="flex items-center justify-between gap-3">
            <span className="text-slate-600">{index === 0 ? 'Tomorrow' : format.format(date)}</span>
            <span className={`tabular-nums ${count ? 'font-semibold' : 'text-slate-400'}`}>
              {count ? `${count} ${count === 1 ? 'card' : 'cards'}` : '–'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Las tarjetas de una en una. En una ronda extra no se guarda nada: las fechas no cambian. */
function CardSession({ session, onDone }: { session: Session; onDone: () => void }) {
  const queryClient = useQueryClient();
  const { cards, extra } = session;
  const [results, setResults] = useState<boolean[]>([]);
  const review = useMutation({
    mutationFn: ({ id, known }: { id: number; known: boolean }) => reviewWord(id, known),
    onSuccess: (_entry, { known }) => {
      setResults((done) => [...done, known]);
      // El contador del menú baja con cada tarjeta, aunque se salga sin terminar.
      queryClient.invalidateQueries({ queryKey: ['vocabulary', 'due'] });
    },
  });
  const current = cards[results.length];
  const finished = results.length === cards.length;

  function answer(known: boolean) {
    if (extra) {
      setResults((done) => [...done, known]);
    } else {
      review.mutate({ id: current.id, known });
    }
  }

  function finish() {
    // Al volver a la baraja se ven las cajas y las fechas nuevas.
    queryClient.invalidateQueries({ queryKey: ['vocabulary'] });
    onDone();
  }

  return (
    <>
      <header className="flex flex-col gap-3">
        <div className="flex flex-col items-center gap-1 text-center">
          <div>
            <button
              type="button"
              onClick={finish}
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              <Icon name="arrowLeft" /> Your deck
            </button>
            <h1>{extra ? 'Extra round' : 'Cards'}</h1>
          </div>
          {!finished && (
            <p className="text-sm text-slate-600 tabular-nums">
              Card {results.length + 1} of {cards.length}
            </p>
          )}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
          <div
            className="h-full rounded-full bg-blue-600 transition-[width] duration-300"
            style={{ width: `${(results.length / cards.length) * 100}%` }}
          />
        </div>
      </header>

      <ErrorMessage error={review.error} />

      {!finished && (
        <Card
          key={current.id}
          entry={current}
          options={session.options}
          busy={review.isPending}
          onAnswer={answer}
        />
      )}

      {finished && <Summary results={results} extra={extra} onDone={finish} />}
    </>
  );
}

type CardProps = {
  entry: VocabularyEntry;
  options: Options;
  busy: boolean;
  onAnswer: (known: boolean) => void;
};

/**
 * Una tarjeta. Delante, la palabra inglesa con su ejemplo (o la traducción, al revés); detrás, la
 * respuesta, el ejemplo y un botón para oírla. Escribiendo, se gira al comprobar y dice si se ha
 * acertado, pero quien decide si la sabía es la persona (puede haber escrito un sinónimo).
 */
function Card({ entry, options, busy, onAnswer }: CardProps) {
  const [flipped, setFlipped] = useState(false);
  const [typed, setTyped] = useState('');
  const prompt = options.reverse ? entry.translation : entry.word;
  const answer = options.reverse ? entry.word : entry.translation;
  const right = options.typing && flipped ? matchesAnswer(typed, answer) : null;

  // Espacio gira la tarjeta; 1 = no la sabía, 2 = la sabía. Mientras se escribe no cuentan.
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === ' ' && !options.typing) {
        event.preventDefault();
        setFlipped(true);
      } else if (flipped && !busy && (event.key === '1' || event.key === '2')) {
        // Si no, la tecla se escribiría en la casilla de la tarjeta siguiente, que coge el foco.
        event.preventDefault();
        onAnswer(event.key === '2');
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [flipped, busy, onAnswer, options.typing]);

  function check(event: FormEvent) {
    event.preventDefault();
    if (!typed.trim()) return;
    // Sin el foco en la casilla, las teclas 1 y 2 vuelven a servir para contestar.
    (document.activeElement as HTMLElement | null)?.blur();
    setFlipped(true);
  }

  const front = (
    <>
      <BoxDots box={entry.box} />
      <span lang={options.reverse ? 'es' : 'en'} className="font-display text-6xl font-semibold">
        {prompt}
      </span>
      {/* Al revés, el ejemplo diría la respuesta: va detrás. */}
      {!options.reverse && <Example entry={entry} />}
    </>
  );

  return (
    <section className="flex flex-col gap-4" aria-label={`Card: ${prompt}`}>
      <div className="[perspective:1200px]">
        <div
          className={`relative min-h-80 transition-transform duration-500 ease-(--ease-out) [transform-style:preserve-3d] motion-reduce:transition-none ${
            flipped ? '[transform:rotateY(180deg)]' : ''
          }`}
        >
          {options.typing ? (
            <form
              onSubmit={check}
              aria-hidden={flipped}
              className={`${FACE} bg-surface ring-slate-200`}
            >
              {front}
              <div className="flex w-full max-w-sm gap-2">
                <input
                  aria-label={options.reverse ? 'The word in English' : 'The meaning in Spanish'}
                  lang={options.reverse ? 'en' : 'es'}
                  className="field-input min-w-0 flex-1 text-center text-lg"
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  disabled={flipped}
                  value={typed}
                  onChange={(event) => setTyped(event.target.value)}
                />
                <button type="submit" className="button button-primary" disabled={flipped}>
                  Check
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setFlipped(true)}
              aria-hidden={flipped}
              tabIndex={flipped ? -1 : 0}
              className={`${FACE} bg-surface ring-slate-200`}
            >
              {front}
              {/* En el móvil no hay barra espaciadora; en el ordenador, sí. */}
              <span className="text-sm text-blue-800 sm:hidden">Tap to see the answer</span>
              <span className="hidden text-sm text-blue-800 sm:inline">
                Click or press Space to see the answer
              </span>
            </button>
          )}
          <div
            aria-hidden={!flipped}
            className={`${FACE} bg-blue-50 ring-blue-100 [transform:rotateY(180deg)]`}
          >
            {right !== null && (
              <p
                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                  right
                    ? 'animate-bounce-once bg-emerald-100 text-emerald-800'
                    : 'bg-red-50 text-red-800'
                }`}
              >
                <Icon name={right ? 'check' : 'x'} className="mr-1 size-4" />
                {right ? 'Right!' : `You wrote “${typed.trim()}”`}
              </p>
            )}
            <span lang={options.reverse ? 'es' : 'en'} className="text-sm text-slate-600">
              {prompt}
            </span>
            <span
              lang={options.reverse ? 'en' : 'es'}
              className="font-display text-5xl font-semibold"
            >
              {answer}
            </span>
            {/* El ejemplo también detrás: al girar la tarjeta no se pierde el contexto. */}
            <Example entry={entry} />
            {flipped && <ListenButton word={entry.word} label="Listen" />}
          </div>
        </div>
      </div>

      {flipped && (
        <div className="grid animate-pop grid-cols-2 gap-3">
          <button
            type="button"
            className="button border-red-300 py-3 text-base text-red-700 hover:bg-red-50"
            disabled={busy}
            onClick={() => onAnswer(false)}
          >
            I didn&apos;t know it <kbd className="ml-1 text-xs opacity-60">1</kbd>
          </button>
          <button
            type="button"
            className="button button-primary py-3 text-base"
            disabled={busy}
            onClick={() => onAnswer(true)}
          >
            I knew it <kbd className="ml-1 text-xs opacity-60">2</kbd>
          </button>
        </div>
      )}
    </section>
  );
}

/** Cada cara de la tarjeta. */
const FACE =
  'absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl p-6 text-center shadow-lg ring-1 shadow-slate-900/5 [backface-visibility:hidden]';

/** La frase de ejemplo con la palabra resaltada. */
function Example({ entry }: { entry: VocabularyEntry }) {
  if (!entry.exampleSentence) return null;
  return (
    <span className="max-w-md text-lg text-slate-600 italic">
      “
      {splitAroundWord(entry.exampleSentence, entry.word).map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index} className="marker not-italic">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
      ”
    </span>
  );
}

/** En qué caja está la tarjeta: 5 puntos, llenos hasta su caja. */
function BoxDots({ box }: { box: number }) {
  return (
    <span className="flex gap-1" aria-label={`Level ${box} of 5`}>
      {[1, 2, 3, 4, 5].map((level) => (
        <span
          key={level}
          className={`size-1.5 rounded-full ${level <= box ? 'bg-emerald-500' : 'bg-slate-200'}`}
        />
      ))}
    </span>
  );
}

type SummaryProps = { results: boolean[]; extra: boolean; onDone: () => void };

/** Al terminar: cuántas sabía y volver a la baraja. */
function Summary({ results, extra, onDone }: SummaryProps) {
  const known = results.filter(Boolean).length;
  return (
    <section
      aria-live="polite"
      className="flex animate-pop flex-col items-center gap-3 rounded-2xl bg-surface p-8 text-center ring-1 ring-slate-200"
    >
      <p className="font-display text-5xl font-semibold tabular-nums">
        {known} / {results.length}
      </p>
      <h2 className="text-2xl">{extra ? 'Extra round done!' : 'Cards done for today!'}</h2>
      <p className="max-w-sm text-slate-600">
        {extra
          ? "This round doesn't change when your cards come back. The real ones are waiting for you tomorrow."
          : 'The words you knew come back in a few days; the others, tomorrow. A little every day is how they stick.'}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="button button-primary" onClick={onDone}>
          Back to your deck
        </button>
        <Link to="/clips" className="button">
          Practice a scene
        </Link>
      </div>
    </section>
  );
}
