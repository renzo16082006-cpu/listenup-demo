import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchMistakes } from '../api/mistakes';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import { Icon } from '../components/Icon';
import Layout from '../components/Layout';
import type { Mistake, MistakeSource } from '../types/mistakes';
import { grammarTopicFor, mistakesByTopic, topConfusions, topicLink } from '../utils/mistakes';

const FILTERS: { value: MistakeSource | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'GRAMMAR', label: 'Grammar' },
  { value: 'EXAM', label: 'Exams' },
  { value: 'DICTATION', label: 'Scenes' },
];

const SOURCE_NAMES: Record<MistakeSource, string> = {
  GRAMMAR: 'Grammar',
  EXAM: 'Exam',
  DICTATION: 'Scene',
};

/**
 * Página `/mistakes`: todo lo que el usuario ha fallado (gramática, exámenes y escenas). Arriba, lo
 * que más confunde (make → makes) y dónde falla más; abajo, cada fallo con lo que escribió y lo
 * correcto. Los de gramática se repasan desde aquí.
 */
export default function Mistakes() {
  const query = useQuery({ queryKey: ['mistakes'], queryFn: fetchMistakes });
  const [filter, setFilter] = useState<MistakeSource | 'ALL'>('ALL');
  const all = query.data ?? [];
  const shown = filter === 'ALL' ? all : all.filter((mistake) => mistake.source === filter);
  // La hora de entrar en la página: basta para saber qué toca hoy.
  const [now] = useState(() => Date.now());
  const toReview = all.filter((m) => m.source === 'GRAMMAR' && !m.mastered);
  const dueToday = toReview.filter((m) => new Date(m.nextReviewAt).getTime() <= now).length;
  const confusions = topConfusions(shown);
  const topics = mistakesByTopic(shown);

  return (
    <Layout>
      <header className="text-center">
        <h1>My mistakes</h1>
        <p className="text-slate-600">
          Everything you got wrong in grammar, exams and scenes. Look for the ones that repeat: they
          tell you what to review.
        </p>
      </header>

      {query.isPending && <p role="status">Loading your mistakes…</p>}
      <ErrorMessage error={query.error} />
      {query.data && all.length === 0 && (
        <EmptyState
          icon="review"
          title="No mistakes yet"
          action={
            <Link to="/grammar" className="button button-primary">
              Practise grammar
            </Link>
          }
        >
          When you get something wrong in grammar, an exam or a scene, it will appear here with what
          you wrote and the right answer.
        </EmptyState>
      )}

      {all.length > 0 && (
        <>
          <section
            aria-label="Review"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-4 ring-1 ring-slate-200"
          >
            <p>
              <strong className="tabular-nums">{dueToday}</strong> grammar{' '}
              {dueToday === 1 ? 'question' : 'questions'} to review today ·{' '}
              <span className="tabular-nums">{toReview.length}</span> not learnt yet
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/grammar/practice/review"
                className={`button ${dueToday > 0 ? 'button-primary' : ''}`}
              >
                Review today's <Icon name="arrowRight" />
              </Link>
              {toReview.length > 0 && (
                <Link to="/grammar/practice/review?all=1" className="button">
                  Practise all
                </Link>
              )}
            </div>
          </section>

          <div role="group" aria-label="Show" className="flex flex-wrap justify-center gap-2">
            {FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
                className={`button ${filter === option.value ? 'button-primary' : ''}`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {confusions.length > 0 && (
            <section aria-labelledby="confusions" className="flex flex-col gap-2">
              <h2 id="confusions" className="text-center text-lg font-semibold">
                What you mix up most
              </h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {confusions.map((pair) => {
                  const slug = grammarTopicFor(pair.wrote, pair.right);
                  return (
                    <li
                      key={`${pair.wrote}→${pair.right}`}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-surface px-3 py-2 ring-1 ring-slate-200"
                    >
                      <span>
                        <s className="text-red-700">{pair.wrote}</s> →{' '}
                        <strong className="text-emerald-800">{pair.right}</strong>
                      </span>
                      <span className="text-sm text-slate-500 tabular-nums">×{pair.times}</span>
                      {slug && (
                        <Link to={`/grammar/${slug}`} className="ml-auto text-sm">
                          Review the rule
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {topics.length > 0 && (
            <section aria-labelledby="topics" className="flex flex-col gap-2">
              <h2 id="topics" className="text-center text-lg font-semibold">
                Where you fail most
              </h2>
              <ul className="flex flex-col gap-2">
                {topics.slice(0, 8).map((topic) => (
                  <li
                    key={`${topic.source}:${topic.topic}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2 ring-1 ring-slate-200"
                  >
                    <span>
                      <span className="text-xs text-slate-500 uppercase">
                        {SOURCE_NAMES[topic.source]}
                      </span>{' '}
                      <span className="font-medium">{topic.title}</span>
                    </span>
                    <span className="flex items-center gap-3 text-sm">
                      <span className="text-slate-600 tabular-nums">
                        {topic.times} {topic.times === 1 ? 'mistake' : 'mistakes'}
                        {topic.learned > 0 && ` · ${topic.learned} learnt`}
                      </span>
                      <Link to={topicLink(topic.source, topic.topic)}>Practise</Link>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="all" className="flex flex-col gap-2">
            <h2 id="all" className="text-center text-lg font-semibold">
              Every mistake <span className="text-slate-500 tabular-nums">({shown.length})</span>
            </h2>
            <ul className="flex flex-col gap-2">
              {shown.map((mistake) => (
                <MistakeRow key={mistake.id} mistake={mistake} />
              ))}
            </ul>
          </section>
        </>
      )}
    </Layout>
  );
}

function MistakeRow({ mistake }: { mistake: Mistake }) {
  const slug =
    mistake.source === 'DICTATION' ? grammarTopicFor(mistake.lastAnswer, mistake.expected) : null;
  return (
    <li className="flex flex-col gap-1 rounded-lg bg-surface px-3 py-2 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-500">
        <span>
          {SOURCE_NAMES[mistake.source]} · {mistake.topicTitle}
        </span>
        <span className="tabular-nums">
          {mistake.timesWrong > 1 && `×${mistake.timesWrong} · `}
          {new Date(mistake.lastWrongAt).toLocaleDateString()}
          {mistake.mastered && ' · learnt'}
        </span>
      </div>
      <p>{mistake.prompt}</p>
      <p className="flex flex-wrap gap-x-4 text-sm">
        <span>
          You wrote: <s className="text-red-700">{mistake.lastAnswer}</s>
        </span>
        <span>
          Right: <strong className="text-emerald-800">{mistake.expected}</strong>
        </span>
        {slug && <Link to={`/grammar/${slug}`}>Review the rule</Link>}
      </p>
    </li>
  );
}
