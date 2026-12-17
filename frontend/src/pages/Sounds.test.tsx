import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchPronunciation } from '../api/dictionary';
import { SOUNDS } from '../data/sounds';
import { setExplanationLanguage } from '../hooks/useExplanationLanguage';
import Sounds, { PairQuiz, brickRows } from './Sounds';

vi.mock('../api/dictionary');
vi.mock('../api/progress');

const played: string[] = [];

/** El navegador de los tests no reproduce audio: se guarda qué se habría oído. */
class FakeAudio {
  constructor(private readonly url: string) {}
  play() {
    played.push(this.url);
    return Promise.resolve();
  }
}

function renderWithClient(ui: React.ReactNode) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Sounds', () => {
  beforeEach(() => {
    played.length = 0;
    vi.stubGlobal('Audio', FakeAudio);
    vi.mocked(fetchPronunciation).mockImplementation(async (word) => ({
      word,
      sounds: [{ accent: 'US', ipa: null, audioUrl: `https://media.test/${word}-us.mp3` }],
    }));
  });

  it('lays the bricks in rows of N and N - 1, like a wall', () => {
    expect(brickRows([1, 2, 3, 4, 5, 6, 7, 8], 3)).toEqual([
      [1, 2, 3],
      [4, 5],
      [6, 7, 8],
    ]);
    expect(brickRows([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
  });

  it('shows every sound first and filters by type, adding or removing types', () => {
    renderWithClient(<Sounds />);
    const count = (kind: string) => SOUNDS.filter((sound) => sound.kind === kind).length;

    // Los 44 sonidos del inglés, todos al entrar.
    expect(SOUNDS).toHaveLength(44);
    expect(screen.getAllByRole('listitem')).toHaveLength(44);
    fireEvent.click(screen.getByRole('button', { name: /Consonants/ }));
    expect(screen.getAllByRole('listitem')).toHaveLength(count('consonant'));
    fireEvent.click(screen.getByRole('button', { name: /Vowels/ }));
    expect(screen.getAllByRole('listitem')).toHaveLength(count('consonant') + count('vowel'));
    fireEvent.click(screen.getByRole('button', { name: /Consonants/ }));
    expect(screen.getAllByRole('listitem')).toHaveLength(count('vowel'));
    fireEvent.click(screen.getByRole('button', { name: /All/ }));
    expect(screen.getAllByRole('listitem')).toHaveLength(44);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens a card and plays the recording of an example word', async () => {
    renderWithClient(<Sounds />);

    fireEvent.click(screen.getByRole('button', { name: /i corta y relajada/ }));
    const dialog = screen.getByRole('dialog', { name: /i corta y relajada/ });
    fireEvent.click(within(dialog).getAllByRole('button', { name: 'Listen to ship' })[0]);

    await vi.waitFor(() => expect(played).toEqual(['https://media.test/ship-us.mp3']));
  });

  it('moves to the next sound and closes with Escape', () => {
    renderWithClient(<Sounds />);
    fireEvent.click(screen.getByRole('button', { name: /i corta y relajada/ }));

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('dialog', { name: /i larga/ })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the keyboard inside the window and gives the focus back when it closes', () => {
    renderWithClient(<Sounds />);
    const card = screen.getByRole('button', { name: /i corta y relajada/ });
    card.focus();
    fireEvent.click(card);
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close).toHaveFocus();

    // Shift+Tab desde el primer botón va al último de la ventana, no a la página de detrás.
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    const buttons = within(screen.getByRole('dialog')).getAllByRole('button');
    expect(buttons.at(-1)).toHaveFocus();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(card).toHaveFocus();
  });

  it('shows the explanations in English when the user chooses it', () => {
    setExplanationLanguage('en');
    renderWithClient(<Sounds />);

    fireEvent.click(screen.getByRole('button', { name: /short, relaxed i/ }));
    expect(screen.getByText('How to make it:')).toBeInTheDocument();
    expect(screen.getByText(/then ship sounds like sheep/)).toBeInTheDocument();
    setExplanationLanguage('es');
  });

  it('says when a word has no recording', async () => {
    vi.mocked(fetchPronunciation).mockResolvedValue({ word: 'ship', sounds: [] });
    renderWithClient(<Sounds />);

    fireEvent.click(screen.getByRole('button', { name: /i corta y relajada/ }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Listen to ship' })[0]);

    expect(await screen.findByText('(no audio)')).toBeInTheDocument();
  });

  it('says so when the browser cannot play the recording', async () => {
    vi.stubGlobal(
      'Audio',
      class {
        play() {
          return Promise.reject(new Error('NotSupportedError'));
        }
      },
    );
    renderWithClient(<Sounds />);

    fireEvent.click(screen.getByRole('button', { name: /i corta y relajada/ }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Listen to ship' })[0]);

    expect(await screen.findByText('(no audio)')).toBeInTheDocument();
  });

  it('plays one word of a pair and checks which one the user heard', async () => {
    // Siempre el primer par y su segunda palabra: "sheep".
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.9);
    renderWithClient(
      <PairQuiz
        pairs={[
          ['ship', 'sheep'],
          ['sit', 'seat'],
        ]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    await vi.waitFor(() => expect(played).toEqual(['https://media.test/sheep-us.mp3']));
    fireEvent.click(screen.getByRole('button', { name: 'ship' }));

    const result = screen.getByText(/0\/1 right/).parentElement!;
    expect(within(result).getByText('Not quite: it was “sheep”.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'sheep' })).toBeDisabled();
  });
});
