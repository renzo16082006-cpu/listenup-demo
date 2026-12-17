import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { checkLine } from '../api/clips';
import { checkGrammarExercise, fetchExamGrammar } from '../api/grammar';
import { fetchExamClips, saveExamResult } from '../api/progress';
import ClozeLine from '../components/ClozeLine';
import ErrorMessage from '../components/ErrorMessage';
import ExerciseCard from '../components/ExerciseCard';
import Layout from '../components/Layout';
import ClipPlayer from '../components/ClipPlayer';
import type { Clip } from '../types/clip';
import type { ExamExercise } from '../types/grammar';
import { type ExamAnswer, gradeExam, LEVEL_PASS_ACCURACY, pickExamLine } from '../utils/exam';
import { Icon } from '../components/Icon';

type ListeningAnswer = ExamAnswer & { clip: Clip };

/** Lleva el foco al resultado al aparecer (el botón pulsado ya no existe). */
const focusOnMount = (element: HTMLElement | null) => element?.focus();
type GrammarAnswer = { exercise: ExamExercise; correct: boolean };

function fetchExam(): Promise<[Clip[], ExamExercise[]]> {
  return Promise.all([fetchExamClips(), fetchExamGrammar()]);
}

/**
 * Página `/exam`: un examen propio, en dos partes. Listening: una frase de cada escena, sin pistas
 * y sin corrección hasta el final. Grammar: ejercicios de todos los temas. Al final, la nota de
 * cada parte, un nivel orientativo y qué repasar. No se guarda nada: es para medirse, no cuenta
 * como práctica.
 */
export default function Exam() {
  const [listening, setListening] = useState<ListeningAnswer[]>([]);
  const [grammar, setGrammar] = useState<GrammarAnswer[]>([]);
  const start = useMutation({
    mutationFn: fetchExam,
    onMutate: () => {
      setListening([]);
      setGrammar([]);
    },
  });

  if (!start.data || start.isPending) {
    return (
      <Layout>
        <ExamIntro starting={start.isPending} error={start.error} onStart={() => start.mutate()} />
      </Layout>
    );
  }

  const [clips, exercises] = start.data;
  const total = clips.length + exercises.length;
  const done = listening.length + grammar.length;

  if (done === total) {
    return (
      <Layout>
        <ExamResult listening={listening} grammar={grammar} onRestart={() => start.mutate()} />
      </Layout>
    );
  }

  const inListening = listening.length < clips.length;
  return (
    <Layout>
      <h1 className="sr-only">Exam</h1>
      <ExamProgress
        part={inListening ? 'Part 1 · Listening' : 'Part 2 · Grammar'}
        question={inListening ? listening.length + 1 : grammar.length + 1}
        partTotal={inListening ? clips.length : exercises.length}
        done={done}
        total={total}
      />
      {inListening ? (
        <ListeningQuestion
          key={listening.length}
          clip={clips[listening.length]}
          isLast={listening.length === clips.length - 1}
          onDone={(accuracy) => {
            const clip = clips[listening.length];
            setListening((answers) => [...answers, { clip, level: clip.level, accuracy }]);
          }}
        />
      ) : (
        <GrammarQuestion
          key={grammar.length}
          exercise={exercises[grammar.length]}
          number={grammar.length + 1}
          total={exercises.length}
          onDone={(correct) =>
            setGrammar((answers) => [...answers, { exercise: exercises[grammar.length], correct }])
          }
        />
      )}
    </Layout>
  );
}

type IntroProps = { starting: boolean; error: unknown; onStart: () => void };

function ExamIntro({ starting, error, onStart }: IntroProps) {
  return (
    <section className="flex flex-col gap-5">
      <div className="text-center">
        <h1>Exam</h1>
        <p className="text-slate-600">
          Check where you are. It takes about 10 minutes. Your result is saved in Your progress so
          you can see how you improve (it gives no XP).
        </p>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2">
        <li className="rounded-md border border-slate-200 bg-surface p-4">
          <p className="text-sm font-medium text-slate-500">Part 1</p>
          <p className="font-semibold">Listening</p>
          <p className="text-sm text-slate-600">
            10 sentences from different scenes. Listen as many times as you need and write what you
            hear. No hints, and you see the result at the end.
          </p>
        </li>
        <li className="rounded-md border border-slate-200 bg-surface p-4">
          <p className="text-sm font-medium text-slate-500">Part 2</p>
          <p className="font-semibold">Grammar</p>
          <p className="text-sm text-slate-600">
            10 questions mixed from every topic: tenses, conditionals, modal verbs and more.
          </p>
        </li>
      </ol>
      <p className="text-sm text-slate-600">
        The level you get is only a guide, not an official certificate.
      </p>
      <ErrorMessage error={error} />
      <button
        type="button"
        className="button button-primary self-start"
        disabled={starting}
        onClick={onStart}
      >
        {starting ? 'Preparing…' : 'Start the exam'}
      </button>
    </section>
  );
}

type ProgressProps = {
  part: string;
  question: number;
  partTotal: number;
  done: number;
  total: number;
};

function ExamProgress({ part, question, partTotal, done, total }: ProgressProps) {
  return (
    <div className="flex flex-col gap-2">
      <p className="flex justify-between text-sm font-medium text-slate-600">
        <span>{part}</span>
        <span>
          {question} of {partTotal}
        </span>
      </p>
      <div
        role="progressbar"
        aria-label="Exam progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="h-1.5 overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full bg-blue-600 transition-[width] duration-300"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
    </div>
  );
}

type ListeningProps = { clip: Clip; isLast: boolean; onDone: (accuracy: number) => void };

/** Una frase de una escena: se escucha, se escribe y se pasa a la siguiente sin ver la nota. */
function ListeningQuestion({ clip, isLast, onDone }: ListeningProps) {
  const [lineIndex] = useState(() => pickExamLine(clip));
  const line = clip.lines[lineIndex];
  const [words, setWords] = useState(() => line.blanks.map((blank) => blank.given ?? ''));
  const check = useMutation({
    mutationFn: () => checkLine(clip.id, lineIndex, words),
    onSuccess: (result) => onDone(result.accuracy),
  });

  const wroteSomething = words.some(
    (word, index) => word.trim() !== '' && line.blanks[index].given === undefined,
  );

  function writeWords(start: number, values: string[]) {
    setWords((current) =>
      current.map((word, i) =>
        i >= start && i < start + values.length ? values[i - start] : word,
      ),
    );
  }

  return (
    <section className="flex flex-col gap-4" aria-label="Listening question">
      <ClipPlayer clip={clip} line={line} />
      <p className="text-sm text-slate-600">Write the sentence you hear. One box per word.</p>
      <ClozeLine
        line={line}
        lineNumber={1}
        words={words}
        locked={line.blanks.map((blank) => blank.given !== undefined)}
        onChange={writeWords}
        onFocusWord={() => {}}
        onEnter={() => check.mutate()}
        readOnly={check.isPending}
      />
      <ErrorMessage error={check.error} />
      <button
        type="button"
        className="button button-primary self-start"
        disabled={check.isPending}
        onClick={() => check.mutate()}
      >
        {/* Si no ha escrito nada, que se note que se la salta (cuenta como fallada). */}
        {wroteSomething
          ? isLast
            ? 'Go to grammar'
            : 'Next sentence'
          : isLast
            ? 'Skip and go to grammar'
            : 'Skip this sentence'}
        <Icon name="arrowRight" />
      </button>
    </section>
  );
}

type GrammarProps = {
  exercise: ExamExercise;
  number: number;
  total: number;
  onDone: (correct: boolean) => void;
};

/** Un ejercicio de gramática: se corrige al contestar, con su explicación, como en los temas. */
function GrammarQuestion({ exercise, number, total, onDone }: GrammarProps) {
  const [chosen, setChosen] = useState<string | null>(null);
  const check = useMutation({
    mutationFn: (answer: string) => checkGrammarExercise(exercise.slug, exercise.index, answer),
    onMutate: setChosen,
  });

  return (
    <>
      <ExerciseCard
        exercise={exercise}
        number={number}
        total={total}
        chosen={chosen}
        result={check.data}
        checking={check.isPending}
        onCheck={(answer) => check.mutate(answer)}
        onNext={() => onDone(check.data?.correct === true)}
        lastLabel="See my result"
      />
      <ErrorMessage error={check.error} />
    </>
  );
}

type ResultProps = {
  listening: ListeningAnswer[];
  grammar: GrammarAnswer[];
  onRestart: () => void;
};

function ExamResult({ listening, grammar, onRestart }: ResultProps) {
  const { score, estimatedLevel } = gradeExam(listening);
  const grammarRight = grammar.filter((answer) => answer.correct).length;
  const save = useMutation({ mutationFn: saveExamResult });
  // Se guarda una vez al aparecer el resultado (la ref evita el doble guardado del modo estricto).
  const saved = useRef(false);
  useEffect(() => {
    if (!saved.current) {
      saved.current = true;
      save.mutate({
        listeningScore: score,
        grammarRight,
        grammarTotal: grammar.length,
        estimatedLevel,
      });
    }
  }, [save, score, grammarRight, grammar.length, estimatedLevel]);
  // Un tema por fila aunque haya fallado dos ejercicios suyos.
  const topicsToReview = [
    ...new Map(
      grammar
        .filter((answer) => !answer.correct)
        .map(({ exercise }) => [exercise.slug, exercise.topicTitle]),
    ),
  ];
  const scenesToPractice = listening.filter((answer) => answer.accuracy < LEVEL_PASS_ACCURACY);

  return (
    <section className="flex flex-col gap-6">
      <h1 ref={focusOnMount} tabIndex={-1} className="text-center focus:outline-none">
        Your result
      </h1>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ResultTile label="Listening" value={`${score} / 10`} />
        <ResultTile label="Grammar" value={`${grammarRight} / ${grammar.length}`} />
        <ResultTile label="Listening level" value={estimatedLevel ?? '—'} />
      </dl>
      <p className="text-sm text-slate-600">
        {estimatedLevel
          ? 'The level comes from the listening part and is only a guide, not an official one.'
          : 'No level yet: the easiest sentences were hard this time. Practice some scenes and try again.'}
      </p>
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
          'This result could not be saved.'
        ) : (
          'Saving your result…'
        )}
      </p>

      <div className="grid gap-6 sm:grid-cols-2">
        <ReviewList
          title="Grammar to review"
          empty="You got every grammar question right."
          items={topicsToReview.map(([slug, title]) => ({ to: `/grammar/${slug}`, label: title }))}
        />
        <ReviewList
          title="Scenes to practice"
          empty="You understood every sentence well."
          items={scenesToPractice.map(({ clip, accuracy }) => ({
            to: `/practice/${clip.id}`,
            label: `${clip.title ?? clip.collectionName} · ${Math.round(accuracy * 100)}%`,
          }))}
        />
      </div>

      <button type="button" className="button button-primary self-start" onClick={onRestart}>
        Take another exam
      </button>
    </section>
  );
}

function ResultTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-surface p-4">
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="text-3xl font-bold">{value}</dd>
    </div>
  );
}

type ReviewListProps = { title: string; empty: string; items: { to: string; label: string }[] };

function ReviewList({ title, empty, items }: ReviewListProps) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-center font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-slate-600">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm">
          {items.map((item) => (
            <li key={item.to}>
              <Link to={item.to} className="text-blue-800 underline">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
