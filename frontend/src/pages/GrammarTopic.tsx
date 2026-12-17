import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  checkGrammarExercise,
  fetchGrammarTopic,
  fetchGrammarTopics,
  submitGrammarAttempt,
} from '../api/grammar';
import ErrorMessage from '../components/ErrorMessage';
import ExerciseCard from '../components/ExerciseCard';
import Layout from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { useExplanationLanguage } from '../hooks/useExplanationLanguage';
import type {
  Difficulty,
  GrammarCheck,
  GrammarLevelSummary,
  GrammarTopic as Topic,
} from '../types/grammar';
import {
  LEVEL_NAMES,
  STEP_PASS,
  isUnlocked,
  levelStars,
  nextStep,
  parseRule,
  type RulePiece,
  starCount,
  stepPassed,
  stepUnlocked,
  suggestedLevel,
} from '../utils/grammar';
import { Icon } from '../components/Icon';

const LEVELS: Difficulty[] = ['EASY', 'MEDIUM', 'HARD'];

/** `?level=medium` → `MEDIUM`; cualquier otra cosa, sin nivel elegido. */
function parseLevel(value: string | null): Difficulty | undefined {
  return LEVELS.find((level) => level === value?.toUpperCase());
}

/** "Easy 2": el nombre de un paso (en la dirección y en pantalla van desde 1). */
function stepName(level: Difficulty, step: number): string {
  return `${LEVEL_NAMES[level]} ${step + 1}`;
}

/** Los ejercicios de las últimas rondas de un nivel, en este navegador (para no repetirlos). */
const SEEN_LIMIT = 20;
const seenKey = (slug: string, level: Difficulty) => `listenup:grammar-seen:${slug}:${level}`;

function loadSeen(slug: string, level: Difficulty): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(seenKey(slug, level)) ?? '[]');
    return Array.isArray(value) ? value.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

function saveSeen(slug: string, level: Difficulty, indexes: number[]) {
  const all = [...indexes, ...loadSeen(slug, level).filter((index) => !indexes.includes(index))];
  try {
    localStorage.setItem(seenKey(slug, level), JSON.stringify(all.slice(0, SEEN_LIMIT)));
  } catch {
    // Sin almacenamiento solo se pierde la variedad entre rondas.
  }
}

/**
 * Página `/grammar/:slug?level=&step=`: las reglas del tema, sus tres niveles con sus pasos (Easy 1,
 * Easy 2...) y una ronda de ejercicios al azar del paso elegido, uno a uno. Sin nivel o paso en la
 * dirección se abre el que toca.
 */
export default function GrammarTopic() {
  const { slug = '' } = useParams();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  // Cada "New round" pide otra ronda al azar.
  const [round, setRound] = useState(0);
  const topics = useQuery({ queryKey: ['grammar', user?.id], queryFn: fetchGrammarTopics });
  const summary = topics.data?.find((topic) => topic.slug === slug);
  const levels = summary?.levels;
  const chosen = parseLevel(params.get('level'));
  const level = chosen ?? (levels ? suggestedLevel(levels) : topics.isError ? 'EASY' : undefined);
  const levelSummary = levels?.find((each) => each.level === level);
  const chosenStep = Number(params.get('step')) - 1;
  const step =
    levelSummary && chosenStep >= 0 && chosenStep < levelSummary.steps.length
      ? chosenStep
      : levelSummary
        ? nextStep(levelSummary)
        : Math.max(0, chosenStep);
  // El nivel y el paso que tocan se fijan en la dirección: si no, al guardar la nota cambiarían
  // solos a mitad.
  useEffect(() => {
    if (level && levelSummary && (!chosen || chosenStep !== step)) {
      setParams({ level: level.toLowerCase(), step: String(step + 1) }, { replace: true });
    }
  }, [chosen, chosenStep, level, levelSummary, step, setParams]);
  // Los invitados no guardan notas: para ellos todo está abierto.
  const levelLocked = !!user && !!levels && !!level && !isUnlocked(levels, LEVELS.indexOf(level));
  const stepLocked = !!user && !!levelSummary && !stepUnlocked(levelSummary, step);
  const locked = levelLocked || stepLocked;

  const topic = useQuery({
    queryKey: ['grammar-topic', slug, level, step, round],
    queryFn: () => fetchGrammarTopic(slug, level ?? 'EASY', step, loadSeen(slug, level ?? 'EASY')),
    enabled: level !== undefined && !locked && (levelSummary !== undefined || topics.isError),
    // Una ronda no cambia mientras se hace (ni al volver a la pestaña) y no se guarda al salir.
    staleTime: Infinity,
    gcTime: 0,
  });

  /** Sin paso, el que toca en ese nivel. */
  function choose(next: Difficulty, nextStepIndex?: number) {
    setParams(
      nextStepIndex === undefined
        ? { level: next.toLowerCase() }
        : { level: next.toLowerCase(), step: String(nextStepIndex + 1) },
      { replace: true },
    );
  }

  return (
    <Layout wide>
      <Link to="/grammar" className="-my-2 self-center py-2 text-sm text-blue-800 underline">
        <Icon name="arrowLeft" /> All topics
      </Link>
      {summary && (
        <div className="flex flex-col items-center gap-3 text-center">
          <div>
            <h1>{summary.title}</h1>
            <p className="text-slate-600">{summary.summary}</p>
          </div>
          {level && (
            <LevelTabs levels={summary.levels} current={level} allOpen={!user} onChoose={choose} />
          )}
        </div>
      )}
      {levelSummary && level && levelSummary.steps.length > 1 && (
        <StepTabs
          level={levelSummary}
          current={step}
          allOpen={!user || levelLocked}
          onChoose={(index) => choose(level, index)}
        />
      )}
      {locked && level && (
        <p className="rounded-xl bg-surface p-6 text-center ring-1 ring-slate-200">
          {levelLocked
            ? `Pass every step of ${LEVEL_NAMES[LEVELS[LEVELS.indexOf(level) - 1]]} to unlock ${LEVEL_NAMES[level]}.`
            : `Get 8 out of 10 in ${stepName(level, step - 1)} to unlock ${stepName(level, step)}.`}
        </p>
      )}
      {topic.isFetching && <p role="status">Loading…</p>}
      {topic.isError && <ErrorMessage error={topic.error} />}
      {/* La clave reinicia los ejercicios al cambiar de tema, de nivel o de ronda. */}
      {topic.data && !topic.isFetching && !locked && (
        <Exercises
          key={`${topic.data.slug}-${topic.data.level}-${topic.data.step}-${round}`}
          topic={topic.data}
          onNewRound={() => setRound((count) => count + 1)}
          onChooseLevel={choose}
        />
      )}
    </Layout>
  );
}

type TabsProps = {
  levels: GrammarLevelSummary[];
  current: Difficulty;
  /** Sin sesión no se bloquea nada (no hay notas guardadas). */
  allOpen: boolean;
  onChoose: (level: Difficulty) => void;
};

/** Los tres niveles del tema, con la mejor nota de cada uno y un candado en los que faltan. */
function LevelTabs({ levels, current, allOpen, onChoose }: TabsProps) {
  return (
    <div role="group" aria-label="Level" className="flex flex-wrap justify-center gap-2">
      {levels.map((level, position) => {
        const open = allOpen || isUnlocked(levels, position);
        const started = level.steps.some((step) => step.bestCorrect !== null);
        return (
          <button
            key={level.level}
            type="button"
            disabled={!open}
            aria-pressed={level.level === current}
            onClick={() => onChoose(level.level)}
            title={
              open
                ? undefined
                : `Pass every step of ${LEVEL_NAMES[levels[position - 1].level]} first`
            }
            className={`button flex items-center gap-2 ${
              level.level === current ? 'button-primary' : ''
            } disabled:opacity-50`}
          >
            {LEVEL_NAMES[level.level]}
            {!open && <span className="text-xs">(locked)</span>}
            {started && <SmallStars count={levelStars(level)} />}
          </button>
        );
      })}
    </div>
  );
}

type StepTabsProps = {
  level: GrammarLevelSummary;
  current: number;
  allOpen: boolean;
  onChoose: (step: number) => void;
};

/** Los pasos del nivel (Easy 1, Easy 2...): aprobados con una marca, cerrados con candado. */
function StepTabs({ level, current, allOpen, onChoose }: StepTabsProps) {
  // Con muchos pasos (temas grandes) solo se ve el número, para que quepan en el móvil.
  const compact = level.steps.length > 5;
  return (
    <ol aria-label="Steps" className="flex flex-wrap items-center justify-center gap-2">
      {level.steps.map((step, index) => {
        const open = allOpen || stepUnlocked(level, index);
        const passed = stepPassed(step);
        return (
          <li key={index}>
            <button
              type="button"
              disabled={!open}
              aria-pressed={index === current}
              onClick={() => onChoose(index)}
              title={
                open
                  ? step.bestCorrect !== null
                    ? `Best: ${step.bestCorrect}/${step.total}`
                    : undefined
                  : `Get 8 out of 10 in ${stepName(level.level, index - 1)} first`
              }
              className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ring-1 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                index === current
                  ? 'bg-blue-50 text-blue-800 ring-blue-300'
                  : 'bg-surface text-slate-700 ring-slate-200 hover:bg-slate-100'
              }`}
            >
              {passed && <Icon name="check" className="size-4 text-emerald-600" />}
              {compact ? (
                <>
                  <span className="sr-only">{LEVEL_NAMES[level.level]} </span>
                  {index + 1}
                </>
              ) : (
                stepName(level.level, index)
              )}
              {passed && <span className="sr-only">(passed)</span>}
              {!open && <span className={compact ? 'sr-only' : 'text-xs'}>(locked)</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function SmallStars({ count }: { count: number }) {
  return (
    <span role="img" className="text-xs tracking-wider" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((star) => (
        <span key={star} className={star <= count ? 'text-amber-400' : 'opacity-40'}>
          <Icon name="star" filled={star <= count} className="size-3.5" />
        </span>
      ))}
    </span>
  );
}

type ExercisesProps = {
  topic: Topic;
  onNewRound: () => void;
  onChooseLevel: (level: Difficulty, step?: number) => void;
};

function Exercises({ topic, onNewRound, onChooseLevel }: ExercisesProps) {
  const { user } = useAuth();
  const language = useExplanationLanguage();
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState<string[]>([]);
  // Si acertó cada ejercicio ya pasado, en orden: los puntos de arriba y la racha salen de aquí.
  const [results, setResults] = useState<boolean[]>([]);
  // La corrección de cada ejercicio ya pasado (respuesta y porqué), para repasar los fallos al final.
  const [corrections, setCorrections] = useState<(GrammarCheck | undefined)[]>([]);
  const correctCount = results.filter(Boolean).length;
  const topics = useQuery({ queryKey: ['grammar', user?.id], queryFn: fetchGrammarTopics });
  const position = topics.data?.findIndex((other) => other.slug === topic.slug) ?? -1;
  const nextTopic = position >= 0 ? topics.data?.[position + 1] : undefined;
  const nextLevel = LEVELS[LEVELS.indexOf(topic.level) + 1];
  const total = topic.exercises.length;
  const current = answers.length;
  const finished = current === total;
  const share = total ? correctCount / total : 0;
  const passed = finished && share >= STEP_PASS;
  // Aprobado: al paso siguiente del nivel; con el último, al nivel siguiente; si no hay, al tema
  // siguiente.
  const nextStepIndex = topic.step + 1 < topic.stepCount ? topic.step + 1 : undefined;
  const goOn = passed && nextStepIndex !== undefined;
  const goUp = passed && nextStepIndex === undefined && nextLevel !== undefined;
  // Sin aprobar, lo primero que se ofrece es repetir el paso (con otras preguntas).
  const lowScore = finished && !passed;
  const mistakes = topic.exercises.flatMap((exercise, index) =>
    results[index] === false && corrections[index] ? [{ exercise, check: corrections[index] }] : [],
  );

  // Corrige el ejercicio actual en el servidor; su respuesta se guarda en `answers` al pasar.
  const check = useMutation({
    mutationFn: (answer: string) =>
      checkGrammarExercise(topic.slug, topic.exercises[current].index, answer),
  });

  const save = useMutation({
    mutationFn: (all: string[]) =>
      submitGrammarAttempt(
        topic.slug,
        topic.level,
        topic.step,
        topic.exercises.map((exercise, index) => ({ index: exercise.index, answer: all[index] })),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['grammar'] }),
  });

  function next() {
    const all = [...answers, check.variables ?? ''];
    setAnswers(all);
    setResults((done) => [...done, check.data?.correct === true]);
    setCorrections((done) => [...done, check.data]);
    check.reset();
    if (all.length === total) {
      // La próxima ronda de este nivel trae primero otras preguntas.
      saveSeen(
        topic.slug,
        topic.level,
        topic.exercises.map((exercise) => exercise.index),
      );
      if (user) {
        save.mutate(all);
      }
    }
  }

  return (
    <>
      <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
        {/* En pantallas anchas las reglas quedan fijas al lado del ejercicio, siempre abiertas; en
          el móvil empiezan plegadas: si no, tapan el ejercicio y hay que bajar para verlo. */}
        <details
          className="rounded-xl bg-amber-50/60 p-4 ring-1 ring-amber-200 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto"
          open={isWideScreen()}
        >
          <summary className="flex cursor-pointer items-center gap-2 font-semibold">
            <Icon name="grammar" className="size-4 text-amber-700" />
            Rules and examples
          </summary>
          <ul className="mt-3 flex flex-col gap-3 text-sm" lang={language}>
            {(language === 'en' ? (topic.introEn ?? topic.intro) : topic.intro).map((rule) => (
              <Rule key={rule} rule={rule} />
            ))}
          </ul>
        </details>

        <div className="flex min-w-0 flex-col gap-4">
          <ProgressDots results={results} total={total} />
          {/* Cada ejercicio entra desde la derecha, hacia donde se avanza. */}
          {!finished && (
            <div key={current} className="animate-slide-in [--slide-x:16px] [--slide-y:0px]">
              <ExerciseCard
                exercise={topic.exercises[current]}
                number={current + 1}
                total={total}
                chosen={check.variables ?? null}
                result={check.data}
                checking={check.isPending}
                onCheck={(answer) => check.mutate(answer)}
                onNext={next}
              />
            </div>
          )}
          {!finished && <ErrorMessage error={check.error} />}

          {finished && (
            <section
              ref={focusOnMount}
              tabIndex={-1}
              aria-live="polite"
              className="flex animate-pop flex-col items-center gap-3 rounded-xl bg-surface p-6 text-center ring-1 ring-slate-200 focus:outline-none"
            >
              <Stars count={starCount(share)} />
              <h2 className="text-3xl">
                You got {correctCount} out of {total}
              </h2>
              <p className="text-slate-600">
                {goOn
                  ? `${stepName(topic.level, topic.step)} passed. ${stepName(topic.level, nextStepIndex)} is open, with new questions.`
                  : goUp
                    ? `You passed every step of ${LEVEL_NAMES[topic.level]}. ${LEVEL_NAMES[nextLevel]} is open!`
                    : verdict(share)}
              </p>
              {lowScore && (
                <p className="text-sm text-slate-600">
                  You need {Math.ceil(STEP_PASS * total)} out of {total} to pass{' '}
                  {stepName(topic.level, topic.step)}. Try again: you will get different questions.
                </p>
              )}
              {passed && <NextStarHint correct={correctCount} total={total} />}
              {save.data && (
                <p className="text-sm text-slate-600">
                  Your best score in {stepName(topic.level, topic.step)}: {save.data.bestCorrect}/
                  {save.data.total}
                </p>
              )}
              {!user && (
                <p className="text-sm text-slate-600">
                  <Link to="/login" className="font-medium underline">
                    Sign in
                  </Link>{' '}
                  to keep your best score.
                </p>
              )}
              <ErrorMessage error={save.error} />
              <div className="flex flex-wrap justify-center gap-2">
                {goOn && (
                  <button
                    type="button"
                    className="button button-primary"
                    // Espera a que se guarde la nota: con ella se abre el paso.
                    disabled={save.isPending}
                    onClick={() => onChooseLevel(topic.level, nextStepIndex)}
                  >
                    Next: {stepName(topic.level, nextStepIndex)} <Icon name="arrowRight" />
                  </button>
                )}
                {goUp && (
                  <button
                    type="button"
                    className="button button-primary"
                    // Espera a que se guarde la nota: con ella se abre el nivel.
                    disabled={save.isPending}
                    onClick={() => onChooseLevel(nextLevel, 0)}
                  >
                    Next level: {LEVEL_NAMES[nextLevel]} <Icon name="arrowRight" />
                  </button>
                )}
                {lowScore && (
                  <button type="button" className="button button-primary" onClick={onNewRound}>
                    Try again
                  </button>
                )}
                {!goUp && !goOn && nextTopic && (
                  <Link
                    to={`/grammar/${nextTopic.slug}`}
                    className={`button ${lowScore ? '' : 'button-primary'}`}
                  >
                    Next: {nextTopic.title} <Icon name="arrowRight" />
                  </Link>
                )}
                {!lowScore && (
                  <button
                    type="button"
                    className={`button ${goUp || goOn || nextTopic ? '' : 'button-primary'}`}
                    onClick={onNewRound}
                  >
                    New round
                  </button>
                )}
                <Link to="/grammar" className="button">
                  All topics
                </Link>
              </div>
            </section>
          )}
          {finished && mistakes.length > 0 && <Mistakes mistakes={mistakes} />}
        </div>
      </div>
    </>
  );
}

/** Cuántos aciertos más hacían falta para la siguiente estrella ("2 more right for 3 stars"). */
function NextStarHint({ correct, total }: { correct: number; total: number }) {
  const stars = starCount(total ? correct / total : 0);
  if (stars === 3 || total === 0) {
    return null;
  }
  // El mínimo de aciertos con el que starCount da una estrella más (sin errores de coma flotante).
  let needed = correct + 1;
  while (needed < total && starCount(needed / total) <= stars) {
    needed++;
  }
  return (
    <p className="text-sm text-slate-600">
      {needed - correct} more right for {stars + 1} {stars + 1 === 1 ? 'star' : 'stars'}.
    </p>
  );
}

type Mistake = { exercise: Topic['exercises'][number]; check: GrammarCheck };

/** Los ejercicios fallados de la ronda, con la respuesta buena y su porqué. */
function Mistakes({ mistakes }: { mistakes: Mistake[] }) {
  const language = useExplanationLanguage();
  return (
    <section className="flex flex-col gap-3" aria-labelledby="mistakes">
      <h2 id="mistakes" className="text-center text-xl">
        Your mistakes
      </h2>
      <ul className="flex flex-col gap-3">
        {mistakes.map(({ exercise, check }) => (
          <li
            key={exercise.index}
            className="flex flex-col gap-1 rounded-xl bg-surface p-4 text-sm ring-1 ring-slate-200"
          >
            <p className="text-base">{exercise.sentence}</p>
            <p className="font-semibold text-emerald-800">Answer: {check.answer}</p>
            <p className="text-slate-600" lang={language}>
              {language === 'en' ? (check.explanationEn ?? check.explanation) : check.explanation}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Lleva el foco al elemento al aparecer (el resultado de la ronda): el botón pulsado ya no existe y
 * el foco se iría al principio de la página. Fuera del componente, así React la llama una sola vez.
 */
const focusOnMount = (element: HTMLElement | null) => element?.focus({ preventScroll: true });

/** Pantalla en la que caben las reglas al lado del ejercicio (`lg` de Tailwind). */
function isWideScreen(): boolean {
  return window.matchMedia?.('(min-width: 1024px)')?.matches === true;
}

/** Texto con las palabras importantes resaltadas (**así** en el JSON). */
function Rich({ pieces, tone }: { pieces: RulePiece[]; tone: 'rule' | 'example' }) {
  return pieces.map((piece, index) =>
    piece.style === 'strong' ? (
      <strong
        key={index}
        className={
          tone === 'rule' ? 'marker font-semibold text-slate-900' : 'font-semibold text-blue-800'
        }
      >
        {piece.text}
      </strong>
    ) : piece.style === 'wrong' ? (
      <s key={index} className="text-red-700">
        <span className="sr-only">wrong: </span>
        {piece.text}
      </s>
    ) : (
      piece.text
    ),
  );
}

/**
 * Una regla: la forma ("Present simple") en una etiqueta, la explicación con las palabras clave
 * resaltadas y debajo sus ejemplos en inglés, con la parte que importa en azul.
 */
function Rule({ rule }: { rule: string }) {
  const { title, text, examples } = parseRule(rule);
  return (
    <li className="flex flex-col gap-2 border-b border-amber-200/70 pb-3 leading-relaxed last:border-0 last:pb-0">
      <p>
        {title && (
          <span className="mr-1.5 rounded bg-amber-200/70 px-1.5 py-0.5 font-semibold text-slate-900">
            {title}
          </span>
        )}
        <Rich pieces={text} tone="rule" />
      </p>
      {examples.length > 0 && (
        <ul
          className="flex flex-col gap-1 rounded-lg bg-surface/80 px-3 py-2 ring-1 ring-amber-200/70"
          lang="en"
        >
          {examples.map((example, index) => (
            <li key={index} className="flex gap-2">
              <Icon name="arrowRight" className="mt-1 size-3.5 text-amber-600" />
              <span>
                <Rich pieces={example} tone="example" />
              </span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** Un punto por ejercicio: verde si se acertó, rojo si no, azul el actual. Y la racha de aciertos. */
function ProgressDots({ results, total }: { results: boolean[]; total: number }) {
  const lastWrong = results.lastIndexOf(false);
  const streak = results.length - lastWrong - 1;

  return (
    <div className="flex items-center justify-between gap-3">
      <ol
        className="flex flex-wrap gap-1.5"
        aria-label={`${results.length} of ${total} done: ${results.filter(Boolean).length} right, ${
          results.filter((right) => !right).length
        } wrong`}
      >
        {Array.from({ length: total }, (_, index) => (
          <li
            key={index}
            className={`size-2.5 rounded-full transition-colors duration-200 ${
              index < results.length
                ? results[index]
                  ? 'bg-emerald-500'
                  : // Hueco y no relleno: el fallo se distingue sin depender del rojo.
                    'bg-transparent ring-2 ring-red-500 ring-inset'
                : index === results.length
                  ? 'bg-blue-600 ring-4 ring-blue-100'
                  : 'bg-slate-200'
            }`}
          />
        ))}
      </ol>
      {streak >= 2 && (
        <p key={streak} className="animate-pop text-sm font-semibold text-amber-700">
          {streak} in a row!
        </p>
      )}
    </div>
  );
}

function Stars({ count }: { count: number }) {
  return (
    <p role="img" className="text-4xl tracking-widest" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((star) => (
        <span key={star} className={star <= count ? 'text-amber-400' : 'text-slate-300'}>
          <Icon name="star" filled={star <= count} className="size-9" />
        </span>
      ))}
    </p>
  );
}

function verdict(share: number): string {
  if (share >= 0.9) return 'Excellent! You really know this.';
  if (share >= STEP_PASS) return 'Passed! Read the rules once more and go for three stars.';
  if (share >= 0.5) return 'Almost. Check the explanations below and try again.';
  return 'This one is tricky. Read the rules and have another go.';
}
