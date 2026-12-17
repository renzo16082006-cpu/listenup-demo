import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { setSession } from '../api/session';
import { addWord, fetchDailyWords, fetchVocabulary } from '../api/vocabulary';
import type { VocabularyEntry } from '../types/user';
import DailyWords from './DailyWords';

vi.mock('../api/vocabulary');

describe('DailyWords', () => {
  it('adds every word of the day that is not saved yet', async () => {
    setSession({
      accessToken: 'token',
      user: { id: 'u1', email: 'ana@example.com', displayName: 'Ana', role: 'USER' },
    });
    vi.mocked(fetchDailyWords).mockResolvedValue([
      { word: 'afford', meaningEs: 'permitirse', exampleEn: 'I can’t afford it.' },
      { word: 'shy', meaningEs: 'tímido', exampleEn: 'He’s shy.' },
      { word: 'give up', meaningEs: 'rendirse', exampleEn: 'Don’t give up.' },
    ]);
    vi.mocked(fetchVocabulary).mockResolvedValue([{ word: 'shy' } as VocabularyEntry]);
    vi.mocked(addWord).mockResolvedValue({} as never);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <DailyWords />
      </QueryClientProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: '+ Add all 2' }));

    await waitFor(() => expect(addWord).toHaveBeenCalledTimes(2));
    expect(addWord).toHaveBeenCalledWith({
      word: 'afford',
      translation: 'permitirse',
      exampleSentence: 'I can’t afford it.',
    });
    expect(addWord).toHaveBeenCalledWith({
      word: 'give up',
      translation: 'rendirse',
      exampleSentence: 'Don’t give up.',
    });
  });
});
