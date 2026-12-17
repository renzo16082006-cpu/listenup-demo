import { useMutation, useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchGrammarTopics } from '../api/grammar';
import { fetchNextClip, fetchReviewToday, fetchStats } from '../api/progress';
import { fetchDueWords } from '../api/vocabulary';
import { CLIP_LIST_CLASS } from '../components/ClipCard';
import DailyWords from '../components/DailyWords';
import ErrorMessage from '../components/ErrorMessage';
import { Icon, type IconName } from '../components/Icon';
import Layout from '../components/Layout';
import ScoreRing from '../components/ScoreRing';
import SeriesGrid from '../components/SeriesGrid';
import WordOfTheDayCard from '../components/WordOfTheDayCard';
import { useAuth } from '../hooks/useAuth';
import { nextGrammarTopic } from '../utils/grammar';
import Landing from './Landing';

/**
 * Página `/`: quien no ha iniciado sesión ve la portada que explica la web; quien sí, su inicio
 * (el plan de hoy: repaso, una escena nueva y un tema de gramática; palabra del día y series).
 */
export default function Home() {
  const { ready, user } = useAuth();

  if (!ready) {
    return (
      <Layout>
        <p role="status">Loading…</p>
      </Layout>
    );
  }
  return user ? (
    <Dashboard name={user.displayName} userId={user.id} guest={user.guest === true} />
  ) : (
    <Landing />
  );
}

function Dashboard({ name, userId, guest }: { name: string; userId: string; guest: boolean }) {
  const navigate = useNavigate();
  const next = useMutation({
    mutationFn: fetchNextClip,
    onSuccess: (clip) => clip && navigate(`/practice/${clip.id}`),
  });
  const review = useQuery({ queryKey: ['review'], queryFn: fetchReviewToday });
  const grammar = useQuery({ queryKey: ['grammar', userId], queryFn: fetchGrammarTopics });
  const stats = useQuery({ queryKey: ['stats'], queryFn: fetchStats });
  const due = useQuery({ queryKey: ['vocabulary', 'due'], queryFn: fetchDueWords });
  const dueWords = due.data?.length ?? 0;
  const toReview = review.data?.length ?? 0;
  const topic = grammar.data && nextGrammarTopic(grammar.data);
  // Qué pasos del plan están hechos hoy (sin datos aún, ninguno).
  const today = stats.data?.today ?? {};
  const done = [
    review.isSuccess && toReview === 0,
    (today.DICTATION ?? 0) > 0,
    (today.GRAMMAR ?? 0) > 0,
    due.isSuccess && dueWords === 0,
  ];
  const doneCount = done.filter(Boolean).length;

  return (
    <Layout>
      <div className="flex flex-col items-center gap-4 text-center">
        <div>
          <h1>Hi, {name}!</h1>
          <p className="text-slate-600">
            {doneCount === done.length
              ? 'All done for today! Come back tomorrow.'
              : 'Here is your plan for today.'}
          </p>
          {guest && (
            <p className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">
              You are a guest: everything you do here is deleted after 24 hours.
            </p>
          )}
        </div>
        {/* El día de un vistazo: racha, XP de hoy y cuántos pasos del plan están hechos. */}
        <div className="flex items-center gap-5">
          {stats.data && (
            <Link
              to="/progress"
              className="flex items-center gap-5 rounded-lg text-slate-700 hover:text-slate-900"
            >
              <DayStat icon="flame" value={stats.data.streakDays} label="day streak" />
              <DayStat icon="bolt" value={stats.data.todayXp ?? 0} label="XP today" />
            </Link>
          )}
          <div className="flex items-center gap-2">
            <ScoreRing
              value={doneCount / done.length}
              size={52}
              stroke={6}
              label={`${doneCount} of ${done.length} done`}
            >
              <span className="text-sm font-semibold tabular-nums">
                {doneCount}/{done.length}
              </span>
            </ScoreRing>
            <span className="text-sm leading-tight text-slate-600" aria-hidden="true">
              {doneCount} of {done.length}
              <br />
              done
            </span>
          </div>
        </div>
      </div>

      <ol className={CLIP_LIST_CLASS} aria-label="Today">
        <TodayStep
          number={1}
          done={done[0]}
          title="Review your mistakes"
          detail={
            toReview > 0
              ? `${toReview} ${toReview === 1 ? 'scene is' : 'scenes are'} due today.`
              : 'Nothing to review today.'
          }
          action={
            toReview > 0 ? (
              <Link to="/review" className="button button-primary">
                Review
              </Link>
            ) : null
          }
        />
        <TodayStep
          number={2}
          done={done[1]}
          title="Practice a new scene"
          detail="The next scene you have not passed yet."
          action={
            <button
              type="button"
              className="button button-primary"
              disabled={next.isPending}
              onClick={() => next.mutate()}
            >
              Continue practicing <Icon name="arrowRight" />
            </button>
          }
        />
        <TodayStep
          number={3}
          done={done[2]}
          title="Grammar"
          detail={
            topic
              ? `Suggested: ${topic.title}.`
              : grammar.data
                ? 'You have mastered every topic. Try the exam!'
                : 'Short exercises with explanations.'
          }
          action={
            <Link to={topic ? `/grammar/${topic.slug}` : '/exam'} className="button">
              {topic ? 'Start' : 'Exam'}
            </Link>
          }
        />
        <TodayStep
          number={4}
          done={done[3]}
          title="Review your words"
          detail={
            dueWords > 0
              ? `${dueWords} ${dueWords === 1 ? 'card is' : 'cards are'} waiting.`
              : 'No cards today. Add some of today’s words below.'
          }
          action={
            dueWords > 0 ? (
              <Link to="/cards" className="button">
                Cards
              </Link>
            ) : null
          }
        />
      </ol>

      <DailyWords />
      {next.isSuccess && next.data === undefined && (
        <p role="status" className="text-sm text-slate-600">
          You have passed every clip. New scenes are coming soon!
        </p>
      )}
      <ErrorMessage error={next.error} />

      <WordOfTheDayCard />

      <section className="flex flex-col gap-3">
        <h2 className="text-center text-xl font-bold">Collections</h2>
        <SeriesGrid />
      </section>
    </Layout>
  );
}

/** Un dato del día junto al saludo: icono, número grande y qué es. */
function DayStat({ icon, value, label }: { icon: IconName; value: number; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <Icon name={icon} className="size-5 text-amber-600" />
      <span className="flex flex-col leading-tight">
        <span className="text-lg font-semibold tabular-nums">{value}</span>
        <span className="text-xs text-slate-600">{label}</span>
      </span>
    </span>
  );
}

type TodayStepProps = {
  number: number;
  /** Ya hecho hoy: el número pasa a ser un ✓ verde. */
  done: boolean;
  title: string;
  detail: string;
  action: ReactNode;
};

function TodayStep({ number, done, title, detail, action }: TodayStepProps) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      <span
        aria-hidden="true"
        className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${
          done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 text-slate-600'
        }`}
      >
        {done ? <Icon name="check" className="size-4" /> : number}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">
          {title}
          {done && <span className="sr-only"> (done)</span>}
        </p>
        <p className="text-sm text-slate-600">{detail}</p>
      </div>
      {action && <div className="shrink-0 max-sm:basis-full max-sm:pl-11">{action}</div>}
    </li>
  );
}
