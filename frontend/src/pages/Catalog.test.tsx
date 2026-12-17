import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { fetchClips } from '../api/clips';
import { fetchCollections } from '../api/collections';
import type { Clip } from '../types/clip';
import Catalog from './Catalog';

vi.mock('../api/clips');
vi.mock('../api/collections');

const CLIP: Clip = {
  id: 3,
  collectionId: 2,
  collectionName: 'Everyday phrases',
  title: 'At the Café · scene 1',
  youtubeVideoId: 'aB3_dE-6789',
  startSeconds: 10,
  endSeconds: 74.4,
  level: 'B1',
  accent: 'US',
  sourceName: 'Test channel',
  sourceUrl: 'https://example.com/video',
  demo: true,
  hints: [],
  lines: [
    { startSeconds: 10, endSeconds: 40, blanks: [] },
    { startSeconds: 40, endSeconds: 74, blanks: [] },
  ],
};

describe('Catalog', () => {
  it('shows one card per video with a button per scene and filters by series', async () => {
    vi.mocked(fetchCollections).mockResolvedValue([
      { id: 2, name: 'Everyday phrases', description: '', sortOrder: 1, clipCount: 1 },
      { id: 5, name: 'Empty series', description: '', sortOrder: 2, clipCount: 0 },
    ]);
    vi.mocked(fetchClips).mockResolvedValue({
      items: [CLIP, { ...CLIP, id: 4, title: 'At the Café · scene 2', level: 'A2', demo: false }],
      page: 0,
      totalPages: 1,
      totalItems: 2,
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/clips']}>
          <Catalog />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // Las dos escenas del mismo vídeo van en una sola tarjeta.
    expect(await screen.findByRole('link', { name: 'At the Café' })).toHaveAttribute(
      'href',
      '/practice/3',
    );
    expect(screen.getByText('Everyday phrases · 2 scenes')).toBeInTheDocument();
    expect(screen.getByText('A2–B1')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'At the Café, scene 2 (guest session needed)' }),
    ).toHaveAttribute('href', '/practice/4');
    expect(screen.getByText('Free demo: scene 1')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Empty series' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Everyday phrases' }));

    expect(screen.getByRole('button', { name: 'Everyday phrases' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(vi.mocked(fetchClips)).toHaveBeenLastCalledWith(
      { collection: 2, level: undefined, accent: undefined },
      0,
      100,
    );
  });
});
