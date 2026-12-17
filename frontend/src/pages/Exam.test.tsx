import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { checkLine } from '../api/clips';
import { checkGrammarExercise, fetchExamGrammar } from '../api/grammar';
import { fetchExamClips, saveExamResult } from '../api/progress';
import type { Clip } from '../types/clip';
import Exam from './Exam';

vi.mock('../api/clips');
vi.mock('../api/grammar');
vi.mock('../api/progress');
// El reproductor real necesita YouTube.
vi.mock('../components/YouTubeClipPlayer', () => ({ default: () => <p>fake player</p> }));

const CLIP: Clip = {
  id: 7,
  collectionId: 1,
  collectionName: 'Everyday phrases',
  title: 'At the Café',
  youtubeVideoId: 'aB3_dE-6789',
  startSeconds: 10,
  endSeconds: 15,
  level: 'A2',
  accent: 'US',
  sourceName: 'Test channel',
  sourceUrl: 'https://example.com/video',
  demo: false,
  hints: [],
  lines: [
    {
      startSeconds: 10,
      endSeconds: 15,
      blanks: [{ mask: '_' }, { mask: '____' }, { mask: '___' }, { mask: '_____.' }],
    },
  ],
};

function renderExam() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Exam />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Exam', () => {
  it('goes through listening and grammar and shows what to review', async () => {
    vi.mocked(fetchExamClips).mockResolvedValue([CLIP]);
    vi.mocked(saveExamResult).mockResolvedValue({
      listeningScore: 5,
      grammarRight: 0,
      grammarTotal: 1,
      estimatedLevel: null,
      createdAt: '2026-11-20T21:00:00Z',
    });
    vi.mocked(fetchExamGrammar).mockResolvedValue([
      {
        slug: 'past-perfect',
        topicTitle: 'Past perfect',
        index: 3,
        type: 'CHOICE',
        sentence: 'The film ___ started.',
        options: ['had', 'has'],
      },
    ]);
    vi.mocked(checkLine).mockResolvedValue({ tokens: [], accuracy: 0.5, passed: false });
    vi.mocked(checkGrammarExercise).mockResolvedValue({
      correct: false,
      answer: 'had',
      explanation: 'Antes de otro pasado.',
    });
    renderExam();

    fireEvent.click(screen.getByRole('button', { name: 'Start the exam' }));
    expect(await screen.findByText('Part 1 · Listening')).toBeInTheDocument();
    fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'I' } });
    fireEvent.click(screen.getByRole('button', { name: 'Go to grammar' }));

    expect(await screen.findByText('Part 2 · Grammar')).toBeInTheDocument();
    expect(checkLine).toHaveBeenCalledWith(7, 0, ['I', '', '', '']);
    fireEvent.click(screen.getByRole('button', { name: 'has' }));
    expect(await screen.findByText(/the answer is “had”/i)).toBeInTheDocument();
    expect(checkGrammarExercise).toHaveBeenCalledWith('past-perfect', 3, 'has');
    fireEvent.click(screen.getByRole('button', { name: 'See my result' }));

    expect(await screen.findByText('Your result')).toBeInTheDocument();
    expect(screen.getByText('5 / 10')).toBeInTheDocument();
    expect(screen.getByText('0 / 1')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Past perfect' })).toHaveAttribute(
      'href',
      '/grammar/past-perfect',
    );
    expect(screen.getByRole('link', { name: 'At the Café · 50%' })).toHaveAttribute(
      'href',
      '/practice/7',
    );
    // El resultado se guarda una vez para verlo en Progress.
    expect(await screen.findByText(/saved in/i)).toBeInTheDocument();
    expect(saveExamResult).toHaveBeenCalledOnce();
    expect(vi.mocked(saveExamResult).mock.calls[0][0]).toMatchObject({
      listeningScore: 5,
      grammarRight: 0,
      grammarTotal: 1,
    });
  });
});
