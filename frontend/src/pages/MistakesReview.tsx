import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchMockMistakes } from '../api/mockExams';
import ErrorMessage from '../components/ErrorMessage';
import Layout from '../components/Layout';
import { PartView } from './MockPaper';
import { Icon } from '../components/Icon';
import EmptyState from '../components/EmptyState';

/**
 * Página `/exams/review`: las preguntas falladas en los exámenes que toca repasar hoy, con su texto
 * o su audio. Si se aciertan, vuelven más tarde; si no, mañana otra vez.
 */
export default function MistakesReview() {
  const queryClient = useQueryClient();
  // La lista se fija al entrar: corregir cambia lo que toca, pero no la tanda que se está haciendo.
  const query = useQuery({
    queryKey: ['mock-mistakes'],
    queryFn: fetchMockMistakes,
    staleTime: Infinity,
  });
  const [current, setCurrent] = useState(0);

  if (!query.data) {
    return (
      <Layout>
        {query.isPending && <p role="status">Loading your mistakes…</p>}
        <ErrorMessage error={query.error} />
      </Layout>
    );
  }

  const groups = query.data;
  const finished = current >= groups.length;
  const group = groups[current];

  return (
    <Layout>
      <header className="text-center">
        <Link to="/exams" className="-my-2 inline-block py-2 text-sm text-blue-800 underline">
          <Icon name="arrowLeft" /> All exams
        </Link>
        <h1>Mistakes to review</h1>
        {!finished && (
          <p className="text-slate-600">
            {group.examTitle} · {group.paperTitle} ({current + 1} of {groups.length})
          </p>
        )}
      </header>

      {finished && groups.length === 0 ? (
        <EmptyState
          icon="exams"
          title="Nothing to review today"
          action={
            <Link to="/exams" className="button button-primary">
              Practise an exam
            </Link>
          }
        >
          The questions you miss in the exams come back here a few days later.
        </EmptyState>
      ) : finished ? (
        <section className="flex flex-col items-center gap-3 rounded-xl bg-surface p-6 text-center ring-1 ring-slate-200">
          <h2 className="text-2xl">All reviewed!</h2>
          <p className="text-slate-600">
            The questions you got right come back later; the ones you missed, tomorrow.
          </p>
          <Link
            to="/exams"
            className="button button-primary"
            onClick={() => queryClient.invalidateQueries({ queryKey: ['mock-mistakes'] })}
          >
            Back to exams
          </Link>
        </section>
      ) : (
        <PartView
          key={`${group.examId}/${group.paperId}/${group.part.id}`}
          exam={group.examId}
          paper={group.paperId}
          part={group.part}
          isLast={current === groups.length - 1}
          lastLabel="Finish"
          examMode={false}
          onChecked={() => undefined}
          onNext={() => setCurrent((index) => index + 1)}
        />
      )}
    </Layout>
  );
}
