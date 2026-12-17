import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchClip, fetchClips, fetchDemoClips } from '../api/clips';
import { setSession } from '../api/session';
import type { Clip } from '../types/clip';
import Dictation from './Dictation';

vi.mock('../api/clips');
// El ejercicio de verdad necesita YouTube; aquí solo importa si se llega a él.
vi.mock('../components/DictationExercise', () => ({ default: () => <p>the exercise</p> }));

const CLIP: Clip = {
  id: 7,
  collectionId: 1,
  collectionName: 'Everyday phrases',
  title: 'Lost keys · scene 1',
  youtubeVideoId: 'aB3_dE-6789',
  startSeconds: 10,
  endSeconds: 15,
  level: 'A2',
  accent: 'US',
  sourceName: 'Official',
  sourceUrl: 'https://example.com',
  demo: false,
  hints: [],
  lines: [],
};

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/practice/7']}>
        <Routes>
          <Route path="/practice/:clipId" element={<Dictation />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Dictation', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    setSession(null);
    vi.mocked(fetchDemoClips).mockResolvedValue([]);
    vi.mocked(fetchClips).mockResolvedValue({ items: [], page: 0, totalPages: 0, totalItems: 0 });
  });

  it('asks guests to create an account before practicing a scene that is not a demo', async () => {
    vi.mocked(fetchClip).mockResolvedValue(CLIP);
    renderPage();

    expect(await screen.findByText('This scene needs a guest session')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Try it as a guest' }).length).toBeGreaterThan(0);
    expect(screen.queryByText('the exercise')).not.toBeInTheDocument();
  });

  it('lets guests practice the demos', async () => {
    vi.mocked(fetchClip).mockResolvedValue({ ...CLIP, demo: true });
    renderPage();
    expect(await screen.findByText('the exercise')).toBeInTheDocument();
  });

  it('lets a signed-in user practice any scene', async () => {
    setSession({
      accessToken: 'token',
      user: { id: 'u1', email: 'ana@example.com', displayName: 'Ana', role: 'USER' },
    });
    vi.mocked(fetchClip).mockResolvedValue(CLIP);
    renderPage();
    expect(await screen.findByText('the exercise')).toBeInTheDocument();
  });
});
