import { useQuery } from '@tanstack/react-query';
import { type CSSProperties, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchGrammarTopics } from '../api/grammar';
import ErrorMessage from '../components/ErrorMessage';
import Layout from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import type { GrammarLevelSummary, GrammarTopicSummary } from '../types/grammar';
import { LEVEL_NAMES, groupTopics, levelStars, nextGrammarTopic, started } from '../utils/grammar';
import { Icon } from '../components/Icon';

/** "Conditionals and passive" → "conditionals-and-passive", para `?block=`. */
const blockSlug = (group: string) => group.toLowerCase().replace(/\s+/g, '-');

/**
 * Página `/grammar`: el temario por bloques, uno cada vez (pestañas), con sus temas como tarjetas y
 * la mejor nota de cada uno si hay sesión. Sin bloque en la dirección se abre el del tema que toca.
 */
export default function Grammar() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  // La nota depende del usuario: la clave cambia al iniciar o cerrar sesión.
  const topics = useQuery({ queryKey: ['grammar', user?.id], queryFn: fetchGrammarTopics });
  const all = topics.data ?? [];
  const done = all.filter(started).length;
  const groups = groupTopics(all);
  const chosen = groups.findIndex(([group]) => blockSlug(group) === params.get('block'));
  const next = nextGrammarTopic(all);
  const current =
    chosen !== -1
      ? chosen
      : Math.max(
          0,
          groups.findIndex(([group]) => group === next?.group),
        );
  // Hacia dónde se movió el bloque (-1, 0, 1): las tarjetas entran desde ese lado.
  const [shown, setShown] = useState(current);
  const [direction, setDirection] = useState(0);
  if (shown !== current) {
    setDirection(Math.sign(current - shown));
    setShown(current);
  }

  return (
    <Layout wide>
      <header className="flex flex-col items-center gap-2 text-center">
        <div className="max-w-xl">
          <h1>Grammar</h1>
          {/* En el móvil se oculta: deja el temario a la vista sin bajar. */}
          <p className="hidden text-slate-600 sm:block">
            Pick a topic and a level, answer a round of questions and collect up to three stars. Two
            stars open the next level.
          </p>
        </div>
        {user && topics.data && (
          <p className="text-sm text-slate-600">
            <span className="font-display text-2xl font-semibold text-slate-900">{done}</span> of{' '}
            {topics.data.length} topics started
          </p>
        )}
      </header>

      {topics.isPending && <p role="status">Loading topics…</p>}
      {topics.isError && <ErrorMessage error={topics.error} />}
      {groups.length > 0 && (
        <>
          {/* En el móvil las pestañas se deslizan de lado en vez de ocupar varias filas. */}
          <div
            role="group"
            aria-label="Blocks"
            // El borde derecho se difumina en el móvil: avisa de que hay más pestañas.
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0 sm:[mask-image:none]"
          >
            {groups.map(([group, list], index) => (
              <button
                key={group}
                type="button"
                aria-pressed={index === current}
                // En el móvil la pestaña elegida puede quedar fuera, a la derecha: se trae a la vista.
                ref={
                  index === current
                    ? (button) => button?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
                    : undefined
                }
                onClick={() => setParams({ block: blockSlug(group) }, { replace: true })}
                className={`button shrink-0 ${index === current ? 'button-primary' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className={`size-2.5 rounded-full ${GROUP_COLORS[index % GROUP_COLORS.length].dot}`}
                />
                {group}
                <span className="text-xs opacity-75 tabular-nums">
                  {user ? `${list.filter(started).length}/${list.length}` : list.length}
                </span>
              </button>
            ))}
          </div>

          {user && (
            <div
              role="group"
              aria-label="Practise the block"
              className="flex flex-wrap justify-center gap-2"
            >
              <Link
                to={`/grammar/practice/mixed?group=${encodeURIComponent(groups[current][0])}`}
                className="button"
              >
                <Icon name="sparkle" /> Mixed practice
              </Link>
              <Link
                to={`/grammar/practice/placement?group=${encodeURIComponent(groups[current][0])}`}
                className="button"
              >
                <Icon name="check" /> Level test
              </Link>
              <Link to="/grammar/practice/review" className="button">
                <Icon name="review" /> Review my mistakes
              </Link>
            </div>
          )}

          {/* La clave vuelve a montar la lista al cambiar de bloque, y así se repite la entrada. */}
          <ol
            key={current}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            style={{ '--slide-x': `${direction * 24}px` } as CSSProperties}
          >
            {groups[current][1].map((topic, index) => (
              <TopicCard
                key={topic.slug}
                topic={topic}
                // Una tras otra, pero sin que la última tarde: con 8 temas, 280 ms como mucho.
                delay={index * 40}
                upNext={!!user && topic === next}
                numberClass={GROUP_COLORS[current % GROUP_COLORS.length].number}
                // Número del tema en todo el temario: 01, 02... sigue entre bloques.
                number={all.indexOf(topic) + 1}
              />
            ))}
          </ol>
        </>
      )}
    </Layout>
  );
}

/** Un color por bloque, para que el temario no sea todo gris. */
const GROUP_COLORS = [
  { dot: 'bg-blue-500', number: 'text-blue-500' },
  { dot: 'bg-violet-500', number: 'text-violet-500' },
  { dot: 'bg-emerald-500', number: 'text-emerald-600' },
  { dot: 'bg-amber-500', number: 'text-amber-600' },
  { dot: 'bg-rose-500', number: 'text-rose-500' },
];

type CardProps = {
  topic: GrammarTopicSummary;
  number: number;
  numberClass: string;
  /** Retraso de su entrada, en ms. */
  delay: number;
  /** El tema que toca hacer ahora. */
  upNext: boolean;
};

function TopicCard({ topic, number, numberClass, delay, upNext }: CardProps) {
  return (
    <li className="animate-slide-in" style={{ animationDelay: `${delay}ms` }}>
      <Link
        to={`/grammar/${topic.slug}`}
        className={`group flex h-full flex-col gap-1.5 rounded-xl bg-surface p-3 transition-[box-shadow,transform] duration-200 ease-(--ease-out) hover:-translate-y-0.5 hover:shadow-md hover:ring-2 hover:ring-blue-400 active:scale-[0.98] sm:gap-2 sm:p-4 ${
          upNext ? 'ring-2 ring-blue-300' : 'ring-1 ring-slate-200'
        }`}
      >
        <span className="flex items-baseline gap-3">
          <span className={`font-display text-lg font-semibold tabular-nums ${numberClass}`}>
            {String(number).padStart(2, '0')}
          </span>
          <span className="font-medium">{topic.title}</span>
          <span
            aria-hidden="true"
            className="ml-auto text-slate-400 transition-transform duration-200 ease-(--ease-out) group-hover:translate-x-1 group-hover:text-blue-800"
          >
            <Icon name="arrowRight" />
          </span>
        </span>
        {upNext && (
          <span className="self-start rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-800">
            Up next
          </span>
        )}
        <span className="line-clamp-1 text-sm text-slate-600 sm:line-clamp-none">
          {topic.summary}
        </span>
        <LevelStars levels={topic.levels} />
      </Link>
    </li>
  );
}

/** La mejor nota de cada nivel del tema, en una fila; nada si aún no ha hecho ninguno. */
function LevelStars({ levels }: { levels: GrammarLevelSummary[] }) {
  if (levels.every((level) => level.steps.every((step) => step.bestCorrect === null))) {
    return null;
  }
  return (
    <span className="mt-auto flex flex-wrap gap-x-3 pt-1 text-xs text-slate-600">
      {levels.map((level) => {
        const stars = levelStars(level);
        return (
          <span key={level.level} className="flex items-center gap-1">
            {LEVEL_NAMES[level.level]}
            <span role="img" className="tracking-wider" aria-label={`${stars} of 3 stars`}>
              {[1, 2, 3].map((star) => (
                <span key={star} className={star <= stars ? 'text-amber-400' : 'text-slate-300'}>
                  <Icon name="star" filled={star <= stars} className="size-3.5" />
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
