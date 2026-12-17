import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { checkMockPart, fetchMockMistakes } from '../api/mockExams';
import MistakesReview from './MistakesReview';

vi.mock('../api/mockExams');

describe('MistakesReview', () => {
  it('goes through the missed questions with their text and checks only those', async () => {
    vi.mocked(fetchMockMistakes).mockResolvedValue([
      {
        examId: 'b1-preliminary',
        examTitle: 'B1 practice (Preliminary format)',
        paperId: 'reading',
        paperTitle: 'Reading',
        part: {
          id: 'part6',
          title: 'Part 6',
          instructions: 'Write one word.',
          passage: 'I had to look (28) ____ my little brother.',
          choices: null,
          items: [{ id: 'r28', type: 'WORD', prompt: '28', options: null, points: 1 }],
        },
      },
    ]);
    vi.mocked(checkMockPart).mockResolvedValue([
      {
        id: 'r28',
        correct: true,
        answer: 'after',
        explanation: 'Look after = cuidar.',
        explanationEn: 'Look after = take care of.',
        points: 1,
      },
    ]);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <MistakesReview />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/look \(28\) ____ my little brother/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Answer to gap 28'), { target: { value: 'after' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check this part' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Finish' }));
    expect(checkMockPart).toHaveBeenCalledWith('b1-preliminary', 'reading', 'part6', {
      r28: 'after',
    });
    expect(screen.getByRole('heading', { name: 'All reviewed!' })).toBeInTheDocument();
  });
});
