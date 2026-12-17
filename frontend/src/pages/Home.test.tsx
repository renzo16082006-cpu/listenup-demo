import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchDemoClips } from '../api/clips';
import { fetchCollections } from '../api/collections';
import { fetchGrammarTopics } from '../api/grammar';
import { fetchReviewToday, fetchStats } from '../api/progress';
import { setSession } from '../api/session';
import { fetchWordOfTheDay } from '../api/vocabulary';
import type { Collection } from '../types/clip';
import Home from './Home';

vi.mock('../api/clips');
vi.mock('../api/collections');
vi.mock('../api/grammar');
vi.mock('../api/progress');
vi.mock('../api/vocabulary');

const COLLECTIONS: Collection[] = [
  { id: 1, name: 'Everyday phrases', description: '', sortOrder: 1, clipCount: 12 },
  { id: 2, name: 'TED talks', description: '', sortOrder: 2, clipCount: 0 },
];

function renderHome() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Home', () => {
  beforeEach(() => {
    vi.mocked(fetchCollections).mockResolvedValue(COLLECTIONS);
    vi.mocked(fetchDemoClips).mockResolvedValue([]);
    vi.mocked(fetchReviewToday).mockResolvedValue([]);
    vi.mocked(fetchGrammarTopics).mockResolvedValue([]);
    vi.mocked(fetchStats).mockResolvedValue({
      streakDays: 3,
      totalXp: 120,
      mostMissedWords: [],
      weeks: [],
      longestStreak: 3,
      days: [],
      today: { GRAMMAR: 1 },
      todayXp: 12,
    });
    vi.mocked(fetchWordOfTheDay).mockRejectedValue(new Error('offline'));
  });

  it('explains the app to visitors and offers to try it as a guest', async () => {
    setSession(null);
    renderHome();

    expect(screen.getByRole('heading', { name: /how it works/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Try it as a guest' }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /sign up/i })).not.toBeInTheDocument();
    // Solo aparecen las series que tienen clips.
    expect(await screen.findByText('12 scenes')).toBeInTheDocument();
    expect(screen.queryByText('TED talks')).not.toBeInTheDocument();
  });

  it('greets a signed-in user with a plan for today', async () => {
    setSession({
      accessToken: 'token',
      user: { id: 'u1', email: 'ana@example.com', displayName: 'Ana', role: 'USER' },
    });
    vi.mocked(fetchReviewToday).mockResolvedValue([{ id: 4 } as never, { id: 5 } as never]);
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
    renderHome();

    expect(screen.getByRole('heading', { name: 'Hi, Ana!' })).toBeInTheDocument();
    expect(await screen.findByText('2 scenes are due today.')).toBeInTheDocument();
    expect(await screen.findByText('Suggested: Past perfect.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start' })).toHaveAttribute(
      'href',
      '/grammar/past-perfect',
    );
    // El día de un vistazo: racha y XP de hoy.
    expect(await screen.findByText('day streak')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '1 of 4 done' })).toBeInTheDocument();
    // Hoy ya hizo gramática: ese paso sale hecho; el repaso (2 escenas) no.
    const plan = screen.getByRole('list', { name: 'Today' });
    expect(within(plan).getByText('Grammar').textContent).toBe('Grammar (done)');
    expect(within(plan).getByText('Review your mistakes').textContent).toBe('Review your mistakes');
    expect(screen.queryByRole('heading', { name: /how it works/i })).not.toBeInTheDocument();
  });
});
