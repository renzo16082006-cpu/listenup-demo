import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchMockExams, fetchMockMistakes, fetchMockResults } from '../api/mockExams';
import ErrorMessage from '../components/ErrorMessage';
import { Icon, type IconName } from '../components/Icon';
import Layout from '../components/Layout';
import type { MockExamResult } from '../types/mockExam';
import { levelColor } from '../utils/levelColor';

const PAPER_ICONS: Record<string, IconName> = {
  reading: 'reading',
  listening: 'listening',
  writing: 'writing',
  mediation: 'mediation',
  core: 'core',
};

/** La nota más reciente de cada prueba, por "examen/prueba". */
export function latestScores(results: MockExamResult[]): Map<string, MockExamResult> {
  const latest = new Map<string, MockExamResult>();
  for (const result of results) {
    const key = `${result.examId}/${result.paperId}`;
    const seen = latest.get(key);
    if (!seen || result.createdAt > seen.createdAt) latest.set(key, result);
  }
  return latest;
}

/**
 * Página `/exams`: el test rápido de nivel y los exámenes oficiales de práctica (B1 Preliminary...),
 * cada uno con sus pruebas por separado.
 */
export default function MockExams() {
  const exams = useQuery({ queryKey: ['mock-exams'], queryFn: fetchMockExams });
  const mistakes = useQuery({ queryKey: ['mock-mistakes'], queryFn: fetchMockMistakes });
  const results = useQuery({ queryKey: ['mock-results'], queryFn: fetchMockResults });
  const latest = latestScores(results.data ?? []);
  const dueMistakes = (mistakes.data ?? []).reduce(
    (sum, group) => sum + group.part.items.length,
    0,
  );

  return (
    <Layout>
      <header className="text-center">
        <h1>Exams</h1>
        <p className="text-slate-600">
          Practise with the same format as well-known exams. The texts and questions are written for
          ListenUp.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          These are not official exams. ListenUp has no connection with Cambridge University Press
          &amp; Assessment, the British Council or the Escuelas Oficiales de Idiomas; their names
          only say which format each practice test follows.
        </p>
      </header>

      {dueMistakes > 0 && (
        <section className="flex flex-col items-center gap-2 rounded-xl bg-amber-50 p-4 text-center ring-1 ring-amber-200">
          <h2 className="text-xl">Mistakes to review ({dueMistakes})</h2>
          <p className="text-sm text-slate-600">
            Questions you missed in the exams come back a few days later, until you get them right.
          </p>
          <Link to="/exams/review" className="button button-primary">
            Review my mistakes
          </Link>
        </section>
      )}

      <section className="flex flex-col items-center gap-3 rounded-xl bg-surface p-4 text-center ring-1 ring-slate-200">
        <h2 className="text-xl">Quick level test</h2>
        <p className="text-sm text-slate-600">
          10 sentences from the scenes and 10 grammar questions. About 10 minutes.
        </p>
        <Link to="/exam" className="button">
          Start the level test
        </Link>
      </section>

      {exams.isPending && <p role="status">Loading exams…</p>}
      <ErrorMessage error={exams.error} />
      <ul className="grid gap-4 sm:grid-cols-2">
        {exams.data?.map((exam) => (
          <li
            key={exam.id}
            className="flex flex-col gap-3 rounded-xl bg-surface p-4 ring-1 ring-slate-200"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id={`exam-${exam.id}`} className="text-xl">
                {exam.title}
              </h2>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold ring-1 ${levelColor(exam.level)}`}
              >
                {exam.level}
              </span>
            </div>
            <ul className="flex flex-col gap-2" aria-labelledby={`exam-${exam.id}`}>
              {exam.papers.map((paper) => {
                const last = latest.get(`${exam.id}/${paper.id}`);
                return (
                  <li key={paper.id}>
                    <Link
                      to={`/exams/${exam.id}/${paper.id}`}
                      className="flex items-center gap-3 rounded-lg p-2.5 ring-1 ring-slate-200 transition-[box-shadow] duration-150 hover:ring-2 hover:ring-blue-400"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                        <Icon name={PAPER_ICONS[paper.id] ?? 'exams'} className="size-[18px]" />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        {/* "Reading (Comprensión de textos escritos)": el nombre corto va primero. */}
                        <span className="font-semibold">{paper.title}</span>
                        <span className="text-sm text-slate-600">
                          {paper.minutes} min ·{' '}
                          {paper.questions === 0
                            ? 'model answers'
                            : `${paper.questions} ${paper.questions === 1 ? 'question' : 'questions'}`}
                        </span>
                      </span>
                      {last && last.total > 0 && (
                        <span
                          className="shrink-0 text-right text-sm"
                          title={`Last score: ${last.correct}/${last.total}`}
                        >
                          <span className="block font-semibold tabular-nums">
                            {Math.round((last.correct / last.total) * 100)}%
                          </span>
                          <span className="block text-xs text-slate-500">last</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </Layout>
  );
}
