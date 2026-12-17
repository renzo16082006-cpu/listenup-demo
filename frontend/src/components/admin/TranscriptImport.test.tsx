import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createClip } from '../../api/admin';
import type { Collection } from '../../types/clip';
import TranscriptImport from './TranscriptImport';

vi.mock('../../api/admin');
vi.mock('../YouTubeClipPlayer', () => ({ default: () => null }));

const COLLECTIONS: Collection[] = [
  {
    id: 1,
    name: 'Everyday phrases',
    description: '',
    sortOrder: 1,
    clipCount: 0,
  },
  { id: 2, name: 'TED talks', description: '', sortOrder: 2, clipCount: 0 },
];

// Identificador inventado, solo con el formato correcto.
const VIDEO_URL = 'https://youtu.be/aB3_dE-6789';

function type(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function renderImport() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <TranscriptImport collections={COLLECTIONS} onClose={vi.fn()} />
    </QueryClientProvider>,
  );
}

function pasteBatch() {
  type(/youtube link/i, VIDEO_URL);
  type(/collection/i, '2');
  type(/level/i, 'B2');
  type(/accent/i, 'UK');
  type(/source name/i, 'TED');
  type(/source link/i, 'https://example.com/talk');
  type(/transcript lines/i, '0:05\nfirst sentence\n0:09\nsecond sentence\n0:40\nthird one');
  fireEvent.click(screen.getByRole('button', { name: /create drafts/i }));
}

describe('TranscriptImport', () => {
  it('creates one draft per line and warns about the ones to fix', () => {
    renderImport();

    pasteBatch();

    expect(screen.getByRole('heading', { name: 'Drafts (3)' })).toBeInTheDocument();
    expect(screen.getByText(/lasts 31.0 s/i)).toBeInTheDocument();
    expect(screen.getByText(/set the end time/i)).toBeInTheDocument();
  });

  it('opens a draft already filled in and removes it once saved', async () => {
    vi.mocked(createClip).mockResolvedValue({} as never);
    renderImport();
    pasteBatch();

    fireEvent.click(screen.getAllByRole('button', { name: /review and save/i })[0]);
    expect(screen.getByLabelText(/^lines/i)).toHaveValue('0:05 first sentence');
    fireEvent.click(screen.getByRole('button', { name: /save clip/i }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Drafts (2)' })).toBeInTheDocument(),
    );
    expect(createClip).toHaveBeenCalledWith({
      collectionId: 2,
      title: null,
      youtubeUrl: VIDEO_URL,
      startSeconds: 5,
      endSeconds: 9,
      transcript: 'first sentence',
      level: 'B2',
      accent: 'UK',
      sourceName: 'TED',
      sourceUrl: 'https://example.com/talk',
      demo: false,
      timingReviewed: false,
      hints: [],
      lines: [{ startSeconds: 5, endSeconds: null, text: 'first sentence' }],
    });
  });
});
