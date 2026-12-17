import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { fetchGrammarTopics } from '../api/grammar';
import { deleteMockResult, fetchMockResults } from '../api/mockExams';
import { fetchExamResults, fetchProgress, fetchStats } from '../api/progress';
import { setSession } from '../api/session';
import { fetchVocabulary } from '../api/vocabulary';
import Progress from './Progress';

vi.mock('../api/grammar');
vi.mock('../api/mockExams');
vi.mock('../api/progress');
vi.mock('../api/vocabulary');
// El gráfico (Recharts) no hace falta aquí.
vi.mock('../components/StatsPanel', () => ({ default: () => null }));
vi.mock('../components/ExamTrends', () => ({ default: () => null }));

describe('Progress', () => {
  it('shows the streak, the activity calendar and how each skill is going', async () => {
    setSession({
      accessToken: 'token',
      user: { id: 'u1', email: 'ana@example.com', displayName: 'Ana', role: 'USER' },
    });
    vi.mocked(fetchProgress).mockResolvedValue({
      clipsCompleted: 2,
      attempts: 4,
      passedAttempts: 3,
      averageAccuracy: 0.8,
      recent: [],
    });
    vi.mocked(fetchStats).mockResolvedValue({
      streakDays: 2,
      totalXp: 120,
      mostMissedWords: [],
      weeks: [
        { weekStart: '2026-11-02', attempts: 2, averageAccuracy: 0.6, xp: 40 },
        { weekStart: '2026-11-09', attempts: 2, averageAccuracy: 0.75, xp: 80 },
      ],
      longestStreak: 5,
      today: {},
      todayXp: 0,
      days: [
        { date: '2026-11-15', attempts: 0 },
        { date: '2026-11-16', attempts: 3 },
      ],
    });
    vi.mocked(fetchMockResults).mockResolvedValue([
      {
        id: 7,
        examId: 'aptis',
        paperId: 'reading',
        correct: 10,
        total: 24,
        createdAt: '2026-11-21T10:00:00Z',
      },
    ]);
    vi.mocked(deleteMockResult).mockResolvedValue();
    vi.mocked(fetchGrammarTopics).mockResolvedValue([
      {
        slug: 'past-perfect',
        group: 'Verb tenses',
        title: 'Past perfect',
        summary: '',
        levels: [
          { level: 'EASY', exerciseCount: 4, steps: [{ size: 4, bestCorrect: null, total: null }] },
        ],
      },
    ]);
    vi.mocked(fetchVocabulary).mockResolvedValue([]);
    vi.mocked(fetchExamResults).mockResolvedValue([
      {
        listeningScore: 6.5,
        grammarRight: 7,
        grammarTotal: 10,
        estimatedLevel: 'B1',
        createdAt: '2026-11-16T10:00:00Z',
      },
    ]);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <Progress />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/best 5 days/)).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'You practiced on 1 of the last 2 days' }),
    ).toBeVisible();
    expect(screen.getByText('+15 points vs last week.')).toBeInTheDocument();
    expect(screen.getByText('Next: Past perfect.')).toBeInTheDocument();
    expect(screen.getByText('3 of 4 tries passed')).toBeInTheDocument();
    // Hoy (el último día del calendario) ya practicó.
    expect(screen.getByText(/done for today/i)).toBeInTheDocument();
    // Los exámenes guardados, para ver si el nivel sube.
    expect(await screen.findByRole('heading', { name: 'Your exams' })).toBeInTheDocument();
    expect(screen.getByText('6.5 / 10')).toBeInTheDocument();

    // Una nota de práctica se puede quitar (con confirmación).
    vi.stubGlobal('confirm', () => true);
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Remove the score 10 / 24 of A1–C practice reading',
      }),
    );
    await vi.waitFor(() => expect(deleteMockResult).toHaveBeenCalledWith(7, expect.anything()));
    vi.unstubAllGlobals();
  });
});
