import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { checkMockPart, fetchMockExams, fetchMockPaper, saveMockResult } from '../api/mockExams';
import ErrorMessage from '../components/ErrorMessage';
import Layout from '../components/Layout';
import SpokenAudio from '../components/SpokenAudio';
import WritingPart from '../components/WritingPart';
import { useExplanationLanguage } from '../hooks/useExplanationLanguage';
import type { MockItemResult, MockPart } from '../types/mockExam';
import { Icon } from '../components/Icon';
import ScoreRing from '../components/ScoreRing';

/**
 * Página `/exams/:exam/:paper`: una prueba del examen, parte a parte. Cada parte se corrige al
 * terminarla, con la respuesta buena y por qué; al final, la nota de toda la prueba. El reloj cuenta
 * el tiempo oficial, pero no corta: es para practicar a ese ritmo.
 */
export default function MockPaperPage() {
  const { exam = '', paper = '' } = useParams();
  // Cada intento, su semilla: "Try again" trae otras versiones de las partes y otro orden.
  const [seed, setSeed] = useState(newSeed);
  const query = useQuery({
    queryKey: ['mock-paper', exam, paper, seed],
    queryFn: () => fetchMockPaper(exam, paper, seed),
  });
  const [current, setCurrent] = useState(0);
  const [results, setResults] = useState<Record<string, MockItemResult[]>>({});
  // Como en el examen de verdad: sin ver las respuestas hasta terminar la prueba.
  const [examMode, setExamMode] = useState(false);
  const language = useExplanationLanguage();
  // Para el simulacro completo: al terminar, la siguiente prueba del mismo examen.
  const exams = useQuery({ queryKey: ['mock-exams'], queryFn: fetchMockExams });
  const papers = exams.data?.find((each) => each.id === exam)?.papers ?? [];
  const nextPaper = papers[papers.findIndex((each) => each.id === paper) + 1];

  if (!query.data) {
    return (
      <Layout>
        {query.isPending && <p role="status">Loading the exam…</p>}
        <ErrorMessage error={query.error} />
      </Layout>
    );
  }

  const { parts, title, minutes, passMark, levels } = query.data;
  const finished = current === parts.length;
  // Puntos, no aciertos: en el B2 First cada transformación vale 2.
  const right = sumPoints(Object.values(results).flat());
  // El Writing no tiene nota automática: solo cuentan las preguntas con respuesta.
  const scored = parts.filter((part) => part.items.every((item) => item.type !== 'WRITING'));
  const total = scored.reduce((sum, part) => sum + sumPoints(part.items), 0);
  const level = levels.filter((band) => total > 0 && right / total >= band.from).at(-1)?.label;
  const mistakes = scored.flatMap((part) =>
    (results[part.id] ?? [])
      .filter((result) => !result.correct)
      .map((result) => ({
        part,
        result,
        prompt: part.items.find((item) => item.id === result.id)?.prompt ?? '',
      })),
  );

  return (
    <Layout>
      <header className="flex flex-col items-center gap-3 text-center">
        <div>
          <Link to="/exams" className="-my-2 inline-block py-2 text-sm text-blue-800 underline">
            <Icon name="arrowLeft" /> All exams
          </Link>
          <h1>{title}</h1>
        </div>
        {!finished && <Timer minutes={minutes} />}
      </header>

      {current === 0 && Object.keys(results).length === 0 && total > 0 && (
        <label className="flex items-center gap-2 self-start rounded-lg bg-surface px-3 py-2 text-sm ring-1 ring-slate-200">
          <input
            type="checkbox"
            className="size-4"
            checked={examMode}
            onChange={(event) => setExamMode(event.target.checked)}
          />
          Exam mode: see the answers only at the end
        </label>
      )}

      {!finished && (
        <ol className="flex gap-1" aria-label={`Part ${current + 1} of ${parts.length}`}>
          {parts.map((part, index) => (
            <li
              key={part.id}
              className={`h-1.5 flex-1 rounded-full ${
                index < current
                  ? 'bg-emerald-500'
                  : index === current
                    ? 'bg-blue-600'
                    : 'bg-slate-200'
              }`}
            />
          ))}
        </ol>
      )}

      {finished ? (
        <section className="flex flex-col items-center gap-4 rounded-xl bg-surface p-6 text-center ring-1 ring-slate-200">
          {total === 0 ? (
            <h2 className="text-3xl">Writing done!</h2>
          ) : (
            <>
              <h2 className="sr-only">
                You got {right} out of {total}
              </h2>
              <ScoreRing
                value={right / total}
                size={168}
                stroke={12}
                label={`${Math.round((right / total) * 100)} % of the points`}
              >
                <span className="font-display text-4xl font-semibold tabular-nums">
                  {Math.round((right / total) * 100)}%
                </span>
                <span className="text-sm text-slate-600 tabular-nums">
                  {right} / {total}
                </span>
              </ScoreRing>
            </>
          )}
          {level && (
            <p className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-800">
              Estimated level: {level}
              <span className="font-normal text-slate-600"> (approximate)</span>
            </p>
          )}
          <p className="text-slate-600">
            {total === 0
              ? 'Compare your texts with the models and mark yourself with the criteria.'
              : right / total >= passMark
                ? 'That is a pass level for this paper. Well done!'
                : 'Keep practising: look at the explanations of the questions you missed.'}
          </p>
          {scored.length > 1 && (
            <ul
              className="flex w-full max-w-md flex-col gap-2 text-left text-sm"
              aria-label="Score by part"
            >
              {scored.map((part) => {
                const got = sumPoints(results[part.id] ?? []);
                const of = sumPoints(part.items);
                return (
                  <li
                    key={part.id}
                    className="grid grid-cols-[minmax(0,8rem)_1fr_3.5rem] items-center gap-3"
                  >
                    <span className="truncate text-slate-700">{part.title}</span>
                    <span
                      aria-hidden="true"
                      className="h-2 overflow-hidden rounded-full bg-slate-200"
                    >
                      <span
                        className="block h-full rounded-full bg-blue-600 transition-[width] duration-700 ease-(--ease-out)"
                        style={{ width: `${of > 0 ? (got / of) * 100 : 0}%` }}
                      />
                    </span>
                    <span className="text-right text-slate-600 tabular-nums">
                      {got}/{of}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className="button button-primary"
              onClick={() => {
                setResults({});
                setCurrent(0);
                setExamMode(false);
                setSeed(newSeed());
              }}
            >
              Try again
            </button>
            {nextPaper && (
              <Link to={`/exams/${exam}/${nextPaper.id}`} className="button button-primary">
                Next paper: {nextPaper.title} <Icon name="arrowRight" />
              </Link>
            )}
            <Link to="/exams" className="button">
              All exams
            </Link>
          </div>
          {total > 0 && <SaveScore exam={exam} paper={paper} correct={right} />}
        </section>
      ) : null}

      {finished && mistakes.length > 0 ? (
        <section className="flex flex-col gap-3" aria-labelledby="mistakes-title">
          <h2 id="mistakes-title" className="text-center text-xl">
            Your mistakes ({mistakes.length})
          </h2>
          <ul className="flex flex-col gap-2">
            {mistakes.map(({ part, result, prompt }) => (
              <li
                key={result.id}
                className="flex flex-col gap-1 rounded-lg bg-surface p-3 text-sm ring-1 ring-slate-200"
              >
                <p className="text-slate-500">
                  {part.title} · {/^\d+$/.test(prompt) ? `Question ${prompt}` : prompt}
                </p>
                <p className="font-semibold text-emerald-800">Answer: {result.answer}</p>
                <p className="text-slate-600" lang={language}>
                  {language === 'en' ? result.explanationEn : result.explanation}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : finished ? null : parts[current].items.every((item) => item.type === 'WRITING') ? (
        <WritingPart
          key={parts[current].id}
          part={parts[current]}
          isLast={current === parts.length - 1}
          onNext={() => setCurrent((index) => index + 1)}
        />
      ) : (
        <PartView
          key={parts[current].id}
          exam={exam}
          paper={paper}
          part={parts[current]}
          isLast={current === parts.length - 1}
          examMode={examMode}
          onChecked={(partResults) =>
            setResults((done) => ({ ...done, [parts[current].id]: partResults }))
          }
          onNext={() => setCurrent((index) => index + 1)}
        />
      )}
    </Layout>
  );
}

function newSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

function sumPoints(scored: { points: number }[]): number {
  return scored.reduce((sum, each) => sum + each.points, 0);
}

/** Guarda la nota una vez, al terminar la prueba, y dice dónde verla. */
function SaveScore({ exam, paper, correct }: { exam: string; paper: string; correct: number }) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: () => saveMockResult(exam, paper, correct),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mock-results'] }),
  });
  // La ref evita guardarlo dos veces (el modo estricto monta los efectos dos veces).
  const saved = useRef(false);
  useEffect(() => {
    if (!saved.current) {
      saved.current = true;
      save.mutate();
    }
  }, [save]);
  return (
    <p className="text-sm text-slate-600" role="status">
      {save.isSuccess ? (
        <>
          Saved in{' '}
          <Link to="/progress" className="font-medium text-blue-800 underline">
            Your progress
          </Link>
          .
        </>
      ) : save.isError ? (
        'This score could not be saved.'
      ) : (
        'Saving your score…'
      )}
    </p>
  );
}

/** Cuenta atrás del tiempo oficial; al llegar a cero lo dice, pero no corta. */
function Timer({ minutes }: { minutes: number }) {
  const [left, setLeft] = useState(minutes * 60);
  useEffect(() => {
    const timer = window.setInterval(() => setLeft((seconds) => seconds - 1), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const shown = Math.max(0, left);
  return (
    <p
      className={`font-display text-2xl tabular-nums ${left <= 0 ? 'text-red-700' : ''}`}
      aria-label={left <= 0 ? 'Time is up' : `${Math.ceil(shown / 60)} minutes left`}
    >
      {left <= 0 ? "Time's up" : `${Math.floor(shown / 60)}:${String(shown % 60).padStart(2, '0')}`}
    </p>
  );
}

type PartProps = {
  exam: string;
  paper: string;
  part: MockPart;
  isLast: boolean;
  /** El botón de la última parte (por defecto, "See my result"). */
  lastLabel?: string;
  /** Corrige sin enseñar nada y pasa a la siguiente parte: las respuestas, al final. */
  examMode: boolean;
  onChecked: (results: MockItemResult[]) => void;
  onNext: () => void;
};

/** Una parte: instrucciones, texto común, lista común y sus preguntas. */
export function PartView({
  exam,
  paper,
  part,
  isLast,
  lastLabel = 'See my result',
  examMode,
  onChecked,
  onNext,
}: PartProps) {
  const language = useExplanationLanguage();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const check = useMutation({
    // Todas las preguntas que salieron (vacías si no se contestaron): de un banco, el servidor
    // corrige solo esas.
    mutationFn: () =>
      checkMockPart(
        exam,
        paper,
        part.id,
        Object.fromEntries(part.items.map((item) => [item.id, answers[item.id] ?? ''])),
      ),
    onSuccess: (results) => {
      onChecked(results);
      if (examMode) onNext();
    },
  });
  const checked = check.data !== undefined;
  const resultOf = (id: string) => check.data?.find((result) => result.id === id);
  const answer = (id: string, value: string) => setAnswers((all) => ({ ...all, [id]: value }));

  return (
    <section className="flex animate-slide-in flex-col gap-4" aria-labelledby="part-title">
      <div className="text-center">
        <h2 id="part-title" className="text-xl">
          {part.title}
        </h2>
        <p className="text-slate-600">{part.instructions}</p>
      </div>

      {part.passage && (
        <article className="rounded-xl bg-surface p-4 leading-relaxed whitespace-pre-line ring-1 ring-slate-200">
          {part.passage}
        </article>
      )}

      {part.audio && <SpokenAudio lines={part.audio} showTranscript={checked} />}

      {part.choices && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {part.choices.map((choice) => (
            <li
              key={choice.letter}
              className="rounded-lg bg-surface p-3 text-sm ring-1 ring-slate-200"
            >
              <strong className="mr-1.5 text-blue-800">{choice.letter}</strong>
              {choice.text}
            </li>
          ))}
        </ul>
      )}

      <ol className="flex flex-col gap-3">
        {part.items.map((item) => {
          const result = resultOf(item.id);
          return (
            <li
              key={item.id}
              className={`flex flex-col gap-2 rounded-xl p-4 ring-1 ${
                result
                  ? result.correct
                    ? 'bg-emerald-50 ring-emerald-300'
                    : 'bg-red-50 ring-red-300'
                  : 'bg-surface ring-slate-200'
              }`}
            >
              <p className="font-medium whitespace-pre-line">
                {result && <Icon name={result.correct ? 'check' : 'x'} className="mr-1 size-4" />}
                {item.prompt}
              </p>
              {item.audio && <SpokenAudio lines={item.audio} showTranscript={checked} />}
              {item.type === 'CHOICE' && (
                <div role="radiogroup" aria-label={item.prompt} className="grid gap-2">
                  {item.options?.map((option, index) => (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={answers[item.id] === option}
                      disabled={checked}
                      onClick={() => answer(item.id, option)}
                      className={`flex items-center gap-3 rounded-lg border-2 px-3 py-2.5 text-left font-medium transition-[background-color,border-color,transform] duration-150 ease-(--ease-out) active:scale-[0.98] disabled:cursor-default ${optionClass(option, answers[item.id], result)}`}
                    >
                      {/* La letra en su casilla, separada de la respuesta (A, B, C como en el examen). */}
                      <span
                        aria-hidden="true"
                        className="flex size-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-sm font-bold text-slate-600"
                      >
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span
                        className={
                          result && option === answers[item.id] && option !== result.answer
                            ? 'line-through'
                            : undefined
                        }
                      >
                        {option}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {item.type === 'SHARED' && (
                <select
                  aria-label={`Answer to ${item.prompt}`}
                  className="field-input w-28"
                  disabled={checked}
                  value={answers[item.id] ?? ''}
                  onChange={(event) => answer(item.id, event.target.value)}
                >
                  <option value="">Choose…</option>
                  {part.choices?.map((choice) => (
                    <option key={choice.letter} value={choice.letter}>
                      {choice.letter}
                    </option>
                  ))}
                </select>
              )}
              {item.type === 'WORD' && (
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    aria-label={`Answer to gap ${item.prompt}${item.keyword ? `, from ${item.keyword}` : ''}`}
                    className="field-input w-44"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={checked}
                    value={answers[item.id] ?? ''}
                    onChange={(event) => answer(item.id, event.target.value)}
                  />
                  {item.keyword && <KeyWord word={item.keyword} />}
                </div>
              )}
              {item.type === 'TRANSFORMATION' && item.keyword && (
                <div className="flex flex-col items-start gap-2">
                  <KeyWord word={item.keyword} />
                  <p className="whitespace-pre-line">{item.sentence}</p>
                  <input
                    aria-label={`Words for the gap in: ${item.sentence ?? ''}`}
                    className="field-input w-full max-w-md"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={checked}
                    value={answers[item.id] ?? ''}
                    onChange={(event) => answer(item.id, event.target.value)}
                  />
                  {!checked && (
                    <p className="text-sm text-slate-600">
                      {transformationWords(answers[item.id] ?? '')} of 2–5 words · {item.points}{' '}
                      marks
                    </p>
                  )}
                </div>
              )}
              {result && (
                <div className="text-sm">
                  {!result.correct && (
                    <p className="font-semibold text-emerald-800">Answer: {result.answer}</p>
                  )}
                  <p className="text-slate-600" lang={language}>
                    {language === 'en' ? result.explanationEn : result.explanation}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <ErrorMessage error={check.error} />
      {checked ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-semibold">
            {check.data.filter((result) => result.correct).length} / {part.items.length} right
            {sumPoints(part.items) !== part.items.length &&
              ` · ${sumPoints(check.data)} / ${sumPoints(part.items)} marks`}
          </p>
          <button type="button" className="button button-primary" onClick={onNext} autoFocus>
            {isLast ? lastLabel : 'Next part'}
            <Icon name="arrowRight" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="button button-primary self-start"
          disabled={check.isPending}
          onClick={() => check.mutate()}
        >
          {check.isPending
            ? 'Checking…'
            : examMode
              ? isLast
                ? 'Finish'
                : 'Next part'
              : 'Check this part'}
        </button>
      )}
    </section>
  );
}

/**
 * Una opción como tarjeta, igual que en gramática: azul la elegida; tras corregir, verde la buena y
 * en rojo (con el texto tachado) la elegida si estaba mal.
 */
function optionClass(option: string, chosen: string | undefined, result?: MockItemResult) {
  if (result) {
    if (option === result.answer) return 'border-emerald-500 bg-emerald-50 text-emerald-800';
    if (option === chosen) return 'border-red-400 bg-red-50 text-red-800';
    return 'border-slate-200 bg-surface text-slate-500';
  }
  return option === chosen
    ? 'border-blue-600 bg-blue-50 text-blue-900'
    : 'border-slate-200 bg-surface hover:border-blue-400';
}

/** La palabra en mayúsculas de la word formation y de las transformaciones. */
function KeyWord({ word }: { word: string }) {
  return (
    <strong className="rounded-md bg-slate-100 px-2 py-0.5 font-mono tracking-wide text-slate-800 ring-1 ring-slate-300">
      {word}
    </strong>
  );
}

/** Como en Cambridge, una contracción cuenta como dos palabras: "didn't" = did not. */
function transformationWords(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length + (text.match(/['’]/g)?.length ?? 0);
}
