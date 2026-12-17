import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchGrammarTopics } from '../api/grammar';
import { deleteMockResult, fetchMockResults } from '../api/mockExams';
import { fetchExamResults, fetchNextClip, fetchProgress, fetchStats } from '../api/progress';
import { fetchVocabulary } from '../api/vocabulary';
import ActivityCalendar from '../components/ActivityCalendar';
import ErrorMessage from '../components/ErrorMessage';
import Layout from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import type { GrammarTopicSummary } from '../types/grammar';
import type { ExamResultView, RecentAttempt, Stats } from '../types/user';
import { examTrends } from '../utils/examTrends';
import { nextGrammarTopic, started } from '../utils/grammar';
import { Icon } from '../components/Icon';

/** Nombre corto de cada examen de práctica, para la lista de notas. */
const EXAM_NAMES: Record<string, string> = {
  'b1-preliminary': 'B1 practice',
  'b2-first': 'B2 practice',
  'eoi-b2': 'B2 practice (EOI format)',
  aptis: 'A1–C practice',
};

// Recharts pesa mucho: se descarga solo al abrir esta página, no con el resto de la app.
const StatsPanel = lazy(() => import('../components/StatsPanel'));
const ExamTrends = lazy(() => import('../components/ExamTrends'));

const percent = (value: number) => `${Math.round(value * 100)}%`;

/** Página `/progress`: tus cifras, tu semana, las palabras que más fallas y lo último practicado. */
export default function Progress() {
  const navigate = useNavigate();
  const progress = useQuery({ queryKey: ['progress'], queryFn: fetchProgress });
  const stats = useQuery({ queryKey: ['stats'], queryFn: fetchStats });
  const { user } = useAuth();
  const grammar = useQuery({ queryKey: ['grammar', user?.id], queryFn: fetchGrammarTopics });
  const vocabulary = useQuery({ queryKey: ['vocabulary'], queryFn: fetchVocabulary });
  const exams = useQuery({ queryKey: ['exams'], queryFn: fetchExamResults });
  const mockResults = useQuery({ queryKey: ['mock-results'], queryFn: fetchMockResults });
  const queryClient = useQueryClient();
  const removeResult = useMutation({
    mutationFn: deleteMockResult,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mock-results'] }),
  });
  const next = useMutation({
    mutationFn: fetchNextClip,
    onSuccess: (clip) => clip && navigate(`/practice/${clip.id}`),
  });

  return (
    <Layout wide>
      <header className="flex flex-col items-center gap-4 text-center">
        <h1>Your progress</h1>
        <button
          type="button"
          className="button button-primary"
          disabled={next.isPending}
          onClick={() => next.mutate()}
        >
          Continue practicing <Icon name="arrowRight" />
        </button>
      </header>
      {next.isSuccess && next.data === undefined && (
        <p role="status" className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm">
          You have passed every clip. New clips are coming soon!
        </p>
      )}
      <ErrorMessage error={next.error} />

      {(progress.isPending || stats.isPending) && <p role="status">Loading your progress…</p>}
      <ErrorMessage error={progress.error ?? stats.error} />
      {progress.data && stats.data && (
        <>
          <section className="grid items-end gap-8 md:grid-cols-[auto_1fr]" aria-label="Streak">
            <div>
              <p className="font-display text-7xl leading-none font-semibold tabular-nums">
                {stats.data.streakDays}
              </p>
              <p className="mt-1 font-medium">
                day streak
                <span className="font-normal text-slate-600">
                  {' '}
                  · best {stats.data.longestStreak}{' '}
                  {stats.data.longestStreak === 1 ? 'day' : 'days'}
                </span>
              </p>
              <p className="text-sm text-slate-500">
                {/* El último día del calendario es hoy. */}
                {stats.data.days.at(-1)?.attempts
                  ? 'Done for today. Come back tomorrow to keep it going.'
                  : stats.data.streakDays > 0
                    ? 'Practice today to keep it going.'
                    : 'Practice anything today to start a new streak.'}
              </p>
            </div>
            <ActivityCalendar days={stats.data.days} />
          </section>

          <dl className="grid grid-cols-2 border-y border-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-slate-200">
            <Stat label="Total XP" value={String(stats.data.totalXp)} />
            <Stat
              label="Scenes passed"
              value={String(progress.data.clipsCompleted)}
              note={
                progress.data.attempts === 0
                  ? 'No scenes tried yet'
                  : `${progress.data.passedAttempts} of ${progress.data.attempts} ${
                      progress.data.attempts === 1 ? 'try' : 'tries'
                    } passed`
              }
            />
            <Stat label="Average accuracy" value={percent(progress.data.averageAccuracy)} />
            <Stat
              label="Words saved"
              value={String(vocabulary.data?.length ?? '–')}
              note="in My words"
            />
          </dl>

          <Skills
            stats={stats.data}
            accuracy={progress.data.averageAccuracy}
            topics={grammar.data}
            words={vocabulary.data?.length}
          />

          <Suspense fallback={<p role="status">Loading your stats…</p>}>
            <StatsPanel stats={stats.data} />
          </Suspense>

          {exams.data && exams.data.length > 0 && <ExamHistory exams={exams.data} />}
          {mockResults.data && mockResults.data.length > 0 && (
            <section className="flex flex-col gap-3" aria-labelledby="mock-results">
              <h2 id="mock-results" className="text-center text-xl">
                Official exam practice
              </h2>
              {examTrends(mockResults.data).length > 0 && (
                <Suspense fallback={null}>
                  <ExamTrends trends={examTrends(mockResults.data)} names={EXAM_NAMES} />
                </Suspense>
              )}
              <ul className="divide-y divide-slate-200 border-y border-slate-200 text-sm">
                {mockResults.data.map((result) => (
                  <li key={result.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3">
                    <time dateTime={result.createdAt} className="w-28 text-slate-600">
                      {new Date(result.createdAt).toLocaleDateString()}
                    </time>
                    <span>
                      {EXAM_NAMES[result.examId] ?? result.examId} ·{' '}
                      <span className="capitalize">{result.paperId}</span>
                    </span>
                    <strong className="tabular-nums">
                      {result.correct} / {result.total}
                    </strong>
                    <button
                      type="button"
                      className="ml-auto -my-2 py-2 text-sm text-slate-600 underline hover:text-red-700"
                      disabled={removeResult.isPending}
                      aria-label={`Remove the score ${result.correct} / ${result.total} of ${EXAM_NAMES[result.examId] ?? result.examId} ${result.paperId}`}
                      onClick={() => {
                        if (window.confirm('Remove this score from your progress?')) {
                          removeResult.mutate(result.id);
                        }
                      }}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="flex flex-col gap-3">
            <h2 className="text-center text-xl">Recent practice</h2>
            {progress.data.recent.length === 0 ? (
              <p className="border-y border-slate-200 py-6 text-center text-slate-600">
                You have not practiced yet. Press “Continue practicing” to start.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 border-y border-slate-200">
                {progress.data.recent.map((attempt, index) => (
                  <AttemptRow key={index} attempt={attempt} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </Layout>
  );
}

/** Los últimos exámenes: así se ve si el nivel sube. */
function ExamHistory({ exams }: { exams: ExamResultView[] }) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="exams">
      <div className="flex flex-col items-center gap-1 text-center">
        <h2 id="exams" className="text-xl">
          Your exams
        </h2>
        <Link to="/exam" className="text-sm font-medium text-blue-800">
          Take the exam again <Icon name="arrowRight" />
        </Link>
      </div>
      <ul className="divide-y divide-slate-200 border-y border-slate-200">
        {exams.map((exam) => (
          <li
            key={exam.createdAt}
            className="flex flex-wrap items-center gap-x-6 gap-y-1 py-3 text-sm"
          >
            <time dateTime={exam.createdAt} className="w-28 text-slate-600">
              {new Date(exam.createdAt).toLocaleDateString()}
            </time>
            <span>
              Listening <strong className="tabular-nums">{exam.listeningScore} / 10</strong>
            </span>
            <span>
              Grammar{' '}
              <strong className="tabular-nums">
                {exam.grammarRight} / {exam.grammarTotal}
              </strong>
            </span>
            <span>
              Level <strong>{exam.estimatedLevel ?? '—'}</strong>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

type StatProps = { label: string; value: string; note?: string };

function Stat({ label, value, note }: StatProps) {
  return (
    <div className="flex flex-col gap-1 px-1 py-5 sm:px-6 sm:first:pl-0">
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="font-display text-4xl font-semibold tabular-nums">{value}</dd>
      {note && <dd className="text-xs text-slate-500">{note}</dd>}
    </div>
  );
}

/** "2 days ago", "3 hours ago"… */
function timeAgo(isoDate: string): string {
  const seconds = (new Date(isoDate).getTime() - Date.now()) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ];
  const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      return format.format(Math.round(seconds / size), unit);
    }
  }
  return 'just now';
}

function AttemptRow({ attempt }: { attempt: RecentAttempt }) {
  const status = attempt.answerShown
    ? { text: 'Answer shown', dot: 'bg-slate-400', bar: 'bg-slate-400' }
    : attempt.passed
      ? { text: 'Passed', dot: 'bg-emerald-500', bar: 'bg-emerald-500' }
      : { text: 'Not passed', dot: 'bg-red-500', bar: 'bg-red-400' };

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      {/* En el móvil el título ocupa la fila entera; la barra y el botón van debajo. */}
      <div className="min-w-0 flex-1 max-sm:basis-full">
        <p className="truncate font-medium">{attempt.clipTitle ?? `Clip #${attempt.clipId}`}</p>
        <p className="flex items-center gap-2 text-sm text-slate-600">
          <span aria-hidden="true" className={`size-2 rounded-full ${status.dot}`} />
          {status.text} ·{' '}
          <time dateTime={attempt.createdAt} title={new Date(attempt.createdAt).toLocaleString()}>
            {timeAgo(attempt.createdAt)}
          </time>
        </p>
      </div>
      <div className="flex w-32 items-center gap-2 text-sm tabular-nums">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
          <span
            className={`block h-full rounded-full ${status.bar}`}
            style={{ width: percent(attempt.accuracy) }}
          />
        </span>
        <span className="w-9 text-right text-slate-600">{percent(attempt.accuracy)}</span>
      </div>
      <Link to={`/practice/${attempt.clipId}`} className="button">
        Practice again
      </Link>
    </li>
  );
}

type SkillsProps = {
  stats: Stats;
  accuracy: number;
  topics: GrammarTopicSummary[] | undefined;
  words: number | undefined;
};

/** Cómo va cada parte del inglés que se practica aquí, con el siguiente paso de cada una. */
function Skills({ stats, accuracy, topics, words }: SkillsProps) {
  // Precisión de esta semana frente a la anterior (solo si practicó las dos).
  const [lastWeek, thisWeek] = stats.weeks.slice(-2);
  const trend =
    lastWeek?.attempts && thisWeek?.attempts
      ? Math.round((thisWeek.averageAccuracy - lastWeek.averageAccuracy) * 100)
      : null;
  const done = topics?.filter(started).length ?? 0;
  const nextTopic = topics && nextGrammarTopic(topics);

  return (
    <section className="flex flex-col gap-4" aria-labelledby="skills">
      <h2 id="skills" className="text-center text-xl">
        Your skills
      </h2>
      <div className="grid gap-8 sm:grid-cols-3">
        <Skill
          name="Listening"
          value={percent(accuracy)}
          share={accuracy}
          detail={
            trend === null
              ? 'Average accuracy in your dictations.'
              : `${trend >= 0 ? '+' : '−'}${Math.abs(trend)} points vs last week.`
          }
          link={{ to: '/clips', label: 'Practice a scene' }}
        />
        <Skill
          name="Grammar"
          value={topics ? `${done} / ${topics.length}` : '–'}
          share={topics?.length ? done / topics.length : 0}
          detail={nextTopic ? `Next: ${nextTopic.title}.` : 'Topics done.'}
          link={{ to: nextTopic ? `/grammar/${nextTopic.slug}` : '/grammar', label: 'Go on' }}
        />
        <Skill
          name="Vocabulary"
          value={words === undefined ? '–' : String(words)}
          // Una barra que se llena con las primeras 100 palabras.
          share={Math.min(1, (words ?? 0) / 100)}
          detail="Words you saved while practicing."
          link={{ to: '/vocabulary', label: 'Quiz yourself' }}
        />
      </div>
    </section>
  );
}

type SkillProps = {
  name: string;
  value: string;
  /** Parte de la barra que se llena, de 0 a 1. */
  share: number;
  detail: string;
  link: { to: string; label: string };
};

function Skill({ name, value, share, detail, link }: SkillProps) {
  return (
    <div className="flex flex-col gap-2 border-t-2 border-slate-900 pt-3">
      <p className="flex items-baseline justify-between">
        <span className="font-semibold">{name}</span>
        <span className="font-display text-2xl font-semibold tabular-nums">{value}</span>
      </p>
      <span className="h-1.5 overflow-hidden rounded-full bg-slate-200">
        <span
          className="block h-full rounded-full bg-blue-600 transition-[width] duration-500 ease-(--ease-out)"
          style={{ width: `${Math.round(share * 100)}%` }}
        />
      </span>
      <p className="text-sm text-slate-600">{detail}</p>
      <Link
        to={link.to}
        className="inline-flex items-center gap-1 self-start text-sm font-medium text-blue-800"
      >
        {link.label} <Icon name="arrowRight" />
      </Link>
    </div>
  );
}
