import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setSession } from '../api/session';
import {
  addWord,
  fetchDailyWords,
  fetchDueWords,
  fetchVocabulary,
  reviewWord,
} from '../api/vocabulary';
import type { VocabularyEntry } from '../types/user';
import Flashcards from './Flashcards';

vi.mock('../api/vocabulary');

const entry = (id: number, word: string, translation: string, box = 1): VocabularyEntry => ({
  id,
  word,
  translation,
  exampleSentence: `I ${word} it.`,
  clipId: null,
  createdAt: '2026-11-17T10:00:00Z',
  box,
  nextReviewAt: null,
});

function renderCards() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Flashcards />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Flashcards', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    // Las opciones de la sesión se guardan en el navegador: cada prueba empieza sin ellas.
    localStorage.clear();
    setSession({
      accessToken: 'token',
      user: { id: 'u1', email: 'ana@example.com', displayName: 'Ana', role: 'USER' },
    });
  });

  it('shows the deck and saves whether the user knew each card', async () => {
    const due = [entry(1, 'enjoy', 'disfrutar'), entry(2, 'afford', 'permitirse')];
    vi.mocked(fetchDueWords).mockResolvedValue(due);
    vi.mocked(fetchVocabulary).mockResolvedValue([...due, entry(3, 'thorough', 'minucioso', 5)]);
    vi.mocked(reviewWord).mockImplementation(async (id) => entry(id, 'x', 'y'));
    renderCards();

    expect(await screen.findByText('cards to review today')).toBeInTheDocument();
    expect(screen.getByLabelText('Every day: 2')).toBeInTheDocument();
    expect(screen.getByLabelText('Learned: 1')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    expect(screen.getByText('Card 1 of 2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /i knew it/i })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.click(screen.getByRole('button', { name: /i knew it/i }));

    expect(await screen.findByText('Card 2 of 2')).toBeInTheDocument();
    expect(reviewWord).toHaveBeenCalledWith(1, true);
    fireEvent.click(screen.getByRole('button', { name: /afford/i }));
    fireEvent.keyDown(window, { key: '1' });

    expect(await screen.findByText('Cards done for today!')).toBeInTheDocument();
    expect(reviewWord).toHaveBeenCalledWith(2, false);
    expect(screen.getByText('1 / 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to your deck' }));
    expect(await screen.findByRole('heading', { name: 'Your boxes' })).toBeInTheDocument();
  });

  it('can go from Spanish to English and check a typed answer', async () => {
    const due = [entry(1, 'enjoy', 'disfrutar'), entry(2, 'afford', 'permitirse')];
    vi.mocked(fetchDueWords).mockResolvedValue(due);
    vi.mocked(fetchVocabulary).mockResolvedValue(due);
    vi.mocked(reviewWord).mockImplementation(async (id) => entry(id, 'x', 'y'));
    renderCards();

    fireEvent.click(await screen.findByRole('button', { name: 'Spanish to English' }));
    fireEvent.click(screen.getByRole('button', { name: 'Type the answer' }));
    // Se recuerdan para la próxima vez.
    expect(JSON.parse(localStorage.getItem('listenup-card-options')!)).toEqual({
      reverse: true,
      typing: true,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    // Delante sale el español; sin ejemplo, que diría la respuesta.
    expect(screen.getByRole('region', { name: 'Card: disfrutar' })).toBeInTheDocument();
    expect(screen.queryByText(/I enjoy it/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('The word in English'), { target: { value: 'like' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText('You wrote “like”')).toBeInTheDocument();
    // La tecla que contesta no debe acabar escrita en la casilla de la tarjeta siguiente.
    expect(fireEvent.keyDown(window, { key: '1' })).toBe(false);

    expect(await screen.findByText('Card 2 of 2')).toBeInTheDocument();
    expect(reviewWord).toHaveBeenCalledWith(1, false);
    fireEvent.change(screen.getByLabelText('The word in English'), {
      target: { value: ' Afford ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText('Right!')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: '2' });

    expect(await screen.findByText('Cards done for today!')).toBeInTheDocument();
    expect(reviewWord).toHaveBeenCalledWith(2, true);
  });

  it('offers an extra round that does not change the review dates', async () => {
    vi.mocked(fetchDueWords).mockResolvedValue([]);
    vi.mocked(fetchVocabulary).mockResolvedValue([entry(1, 'enjoy', 'disfrutar', 3)]);
    renderCards();

    fireEvent.click(await screen.findByRole('button', { name: 'Practice anyway' }));
    expect(screen.getByRole('heading', { name: 'Extra round' })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyDown(window, { key: '2' });

    expect(await screen.findByText('Extra round done!')).toBeInTheDocument();
    expect(reviewWord).not.toHaveBeenCalled();
  });

  it('offers the words of the day when the deck is empty, and adds one', async () => {
    vi.mocked(fetchDueWords).mockResolvedValue([]);
    vi.mocked(fetchVocabulary).mockResolvedValue([]);
    vi.mocked(fetchDailyWords).mockResolvedValue([
      { word: 'afford', meaningEs: 'permitirse', exampleEn: 'I can’t afford it.' },
    ]);
    vi.mocked(addWord).mockResolvedValue(entry(3, 'afford', 'permitirse'));
    renderCards();

    expect(await screen.findByText(/your deck is empty/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Practice anyway' })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'Add “afford” to My words' }));

    await waitFor(() =>
      expect(addWord).toHaveBeenCalledWith({
        word: 'afford',
        translation: 'permitirse',
        exampleSentence: 'I can’t afford it.',
      }),
    );
  });
});
