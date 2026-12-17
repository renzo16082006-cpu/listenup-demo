import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { checkGrammarExercise } from '../api/grammar';
import { fetchGrammarReview, fetchMixedRound, fetchPlacementTest } from '../api/mistakes';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import ExerciseCard from '../components/ExerciseCard';
import { Icon } from '../components/Icon';
import Layout from '../components/Layout';
import ScoreRing from '../components/ScoreRing';
import type { ExamExercise } from '../types/grammar';

type Mode = 'review' | 'mixed' | 'placement';

type Answer = { exercise: ExamExercise; correct: boolean };

const TITLES: Record<Mode, (group: string) => string> = {
  review: () => 'Review my grammar mistakes',
  mixed: (group) => `Mixed practice · ${group}`,
  placement: (group) => `Level test · ${group}`,
};

const INTROS: Record<Mode, string> = {
  review:
    'The grammar questions you got wrong. Get one right and it comes back later (in 3 days, then 7); get it wrong and it comes back tomorrow.',
  mixed:
    'Ten questions from every topic of the block, all mixed up: you have to decide which rule you need, like in real life.',
  placement:
    'Two questions from each topic of the block. At the end you will see which topics you already know and which ones to study.',
};

/**
 * Página `/grammar/practice/:mode`: una ronda de gramática con ejercicios de varios temas. `review`
 * trae los fallados (`?all=1`: todos los no aprendidos, no solo los de hoy); `mixed`, diez al azar
 * de un bloque (`?group=Basic`); `placement`, dos de cada tema del bloque para ver qué estudiar.
 */
export default function GrammarRound() {
  const mode = (useParams().mode ?? 'mixed') as Mode;
  const [params] = useSearchParams();
  const group = params.get('group') ?? 'Basic';
  const all = params.get('all') === '1';
  const [round, setRound] = useState(0);
  const query = useQuery({
    queryKey: ['grammar-round', mode, group, all, round],
    queryFn: () =>
      mode === 'review'
        ? fetchGrammarReview(all)
        : mode === 'placement'
          ? fetchPlacementTest(group)
          : fetchMixedRound(group),
    // La ronda se fija al entrar: contestar cambia lo que toca repasar, no la tanda en curso.
    staleTime: Infinity,
  });
  const [answers, setAnswers] = useState<Answer[]>([]);
  const title = (TITLES[mode] ?? TITLES.mixed)(group);

  const restart = () => {
    setAnswers([]);
    setRound((value) => value + 1);
  };

  return (
    <Layout>
      <header className="text-center">
        <Link to={mode === 'review' ? '/mistakes' : '/grammar'} className="text-sm">
          <Icon name="arrowLeft" /> {mode === 'review' ? 'My mistakes' : 'All topics'}
        </Link>
        <h1 className="mt-2">{title}</h1>
        <p className="text-slate-600">{INTROS[mode] ?? INTROS.mixed}</p>
      </header>

      {query.isPending && <p role="status">Loading the questions…</p>}
      <ErrorMessage error={query.error} />
      {query.data && query.data.length === 0 && (
        <EmptyState
          icon="review"
          title={all ? 'No grammar mistakes to review' : 'Nothing to review today'}
          action={
            <div className="flex flex-wrap gap-2">
              {!all && (
                <Link to="/grammar/practice/review?all=1" className="button button-primary">
                  Practise all my mistakes
                </Link>
              )}
              <Link to="/mistakes" className="button">
                See my mistakes
              </Link>
            </div>
          }
        >
          {all
            ? 'You have learnt everything you got wrong. Keep practising and new ones will appear here.'
            : 'The questions you got wrong come back the next day. You can still practise all of them now.'}
        </EmptyState>
      )}
      {query.data && query.data.length > 0 && answers.length < query.data.length && (
        <Question
          key={`${round}-${answers.length}`}
          exercise={query.data[answers.length]}
          number={answers.length + 1}
          total={query.data.length}
          // En las rondas mezcladas el tema no se enseña: decidir qué regla toca es lo que se practica.
          showTopic={mode === 'review'}
          onDone={(correct) =>
            setAnswers((done) => [...done, { exercise: query.data[done.length], correct }])
          }
        />
      )}
      {query.data && query.data.length > 0 && answers.length === query.data.length && (
        <RoundResult mode={mode} answers={answers} onRestart={restart} />
      )}
    </Layout>
  );
}

type QuestionProps = {
  exercise: ExamExercise;
  number: number;
  total: number;
  showTopic: boolean;
  onDone: (correct: boolean) => void;
};

function Question({ exercise, number, total, showTopic, onDone }: QuestionProps) {
  const [chosen, setChosen] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const check = useMutation({
    mutationFn: (answer: string) => checkGrammarExercise(exercise.slug, exercise.index, answer),
    onMutate: setChosen,
    // La tabla de fallos cambia con cada corrección.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['mistakes'] }),
  });

  return (
    <div className="flex flex-col gap-2">
      {showTopic && <p className="text-sm font-medium text-slate-500">{exercise.topicTitle}</p>}
      <ExerciseCard
        exercise={exercise}
        number={number}
        total={total}
        chosen={chosen}
        result={check.data}
        checking={check.isPending}
        onCheck={(answer) => check.mutate(answer)}
        onNext={() => onDone(check.data?.correct === true)}
      />
      <ErrorMessage error={check.error} />
    </div>
  );
}

type TopicResult = { slug: string; title: string; right: number; total: number };

/** Aciertos por tema, en el orden en que salieron. */
export function byTopic(answers: Answer[]): TopicResult[] {
  const topics = new Map<string, TopicResult>();
  for (const { exercise, correct } of answers) {
    const topic = topics.get(exercise.slug) ?? {
      slug: exercise.slug,
      title: exercise.topicTitle,
      right: 0,
      total: 0,
    };
    topic.total += 1;
    topic.right += correct ? 1 : 0;
    topics.set(exercise.slug, topic);
  }
  return [...topics.values()];
}

type ResultProps = { mode: Mode; answers: Answer[]; onRestart: () => void };

function RoundResult({ mode, answers, onRestart }: ResultProps) {
  const right = answers.filter((answer) => answer.correct).length;
  const topics = byTopic(answers);
  // En el test de nivel, primero lo que hay que estudiar.
  const ordered =
    mode === 'placement'
      ? [...topics].sort((a, b) => a.right / a.total - b.right / b.total)
      : topics.filter((topic) => topic.right < topic.total);

  return (
    <section
      className="flex flex-col gap-4 rounded-xl bg-surface p-6 ring-1 ring-slate-200"
      aria-label="Result"
    >
      <div className="flex items-center gap-4">
        <ScoreRing
          value={right / answers.length}
          size={96}
          label={`${right} of ${answers.length} right`}
        >
          <span className="text-xl font-bold tabular-nums">
            {right}/{answers.length}
          </span>
        </ScoreRing>
        <p>
          {mode === 'review'
            ? 'The ones you got right come back later; the others, tomorrow.'
            : mode === 'placement'
              ? 'Here is what you already know and what to study first.'
              : right === answers.length
                ? 'Perfect! You know when to use each rule.'
                : 'Look at the topics below and practise them.'}
        </p>
      </div>

      {ordered.length > 0 && (
        <ul className="flex flex-col gap-2">
          {ordered.map((topic) => {
            const share = topic.right / topic.total;
            const label = share === 1 ? 'You know it' : share > 0 ? 'Review it' : 'Study it';
            return (
              <li
                key={topic.slug}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"
              >
                <span className="font-medium">{topic.title}</span>
                <span className="flex items-center gap-3 text-sm">
                  <span
                    className={
                      share === 1
                        ? 'text-emerald-800'
                        : share > 0
                          ? 'text-amber-800'
                          : 'text-red-700'
                    }
                  >
                    {topic.right}/{topic.total} · {label}
                  </span>
                  {share < 1 && <Link to={`/grammar/${topic.slug}`}>Go to topic</Link>}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        {mode !== 'placement' && (
          <button type="button" className="button button-primary" onClick={onRestart}>
            {mode === 'review' ? 'Check for more' : 'Another round'} <Icon name="arrowRight" />
          </button>
        )}
        <Link to="/mistakes" className="button">
          My mistakes
        </Link>
      </div>
    </section>
  );
}
