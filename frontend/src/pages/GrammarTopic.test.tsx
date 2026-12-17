import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkGrammarExercise,
  fetchGrammarTopic,
  fetchGrammarTopics,
  submitGrammarAttempt,
} from '../api/grammar';
import { setSession } from '../api/session';
import type { GrammarTopicSummary, GrammarTopic as Topic } from '../types/grammar';
import GrammarTopic from './GrammarTopic';

vi.mock('../api/grammar');

const TOPIC: Topic = {
  slug: 'obligation',
  title: 'Must, have to and should',
  summary: 'Obligation and advice.',
  intro: ['mustn’t: está prohibido.'],
  level: 'EASY',
  step: 0,
  stepCount: 1,
  exercises: [
    {
      index: 4,
      type: 'CHOICE',
      sentence: 'You ___ smoke here.',
      options: ["mustn't", "don't have to"],
    },
    {
      index: 7,
      type: 'TYPE',
      sentence: 'She ___ work. (have to)',
      options: null,
    },
  ],
};

/** Easy con la nota dada sobre 2 (`null` = sin hacer); Medium y Hard sin hacer. */
function summary(easyBest: number | null): GrammarTopicSummary[] {
  return [
    {
      slug: 'obligation',
      group: 'Modal verbs',
      title: TOPIC.title,
      summary: TOPIC.summary,
      levels: [
        {
          level: 'EASY',
          exerciseCount: 2,
          steps: [{ size: 2, bestCorrect: easyBest, total: easyBest === null ? null : 2 }],
        },
        { level: 'MEDIUM', exerciseCount: 2, steps: [{ size: 2, bestCorrect: null, total: null }] },
        { level: 'HARD', exerciseCount: 2, steps: [{ size: 2, bestCorrect: null, total: null }] },
      ],
    },
  ];
}

function signIn() {
  setSession({
    accessToken: 'token',
    user: { id: 'u1', email: 'ana@example.com', displayName: 'Ana', role: 'USER' },
  });
}

function renderTopic(path = '/grammar/obligation') {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/grammar/:slug" element={<GrammarTopic />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

/** Contesta mal el primero (elegir) y bien el segundo (escribir), y ve la nota. */
async function answerBoth() {
  click("don't have to");
  expect(await screen.findByText("Not quite. The answer is “mustn't”.")).toBeInTheDocument();
  expect(screen.getByText('Está prohibido.')).toBeInTheDocument();
  expect(checkGrammarExercise).toHaveBeenCalledWith('obligation', 4, "don't have to");
  click(/next/i);

  fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'Has  to' } });
  click('Check');
  // Al acertar sale una frase de ánimo (la del ejercicio 2 es "Great job!").
  expect(await screen.findByText('Great job!')).toBeInTheDocument();
  expect(checkGrammarExercise).toHaveBeenCalledWith('obligation', 7, 'Has  to');
  click(/see my result/i);
  expect(screen.getByText('You got 1 out of 2')).toBeInTheDocument();
}

describe('GrammarTopic', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    setSession(null);
    vi.mocked(fetchGrammarTopic).mockResolvedValue(TOPIC);
    // El servidor corrige: mal el primero, bien el segundo.
    vi.mocked(fetchGrammarTopics).mockResolvedValue(summary(null));
    vi.mocked(checkGrammarExercise).mockImplementation(async (_slug, index) =>
      index === 4
        ? { correct: false, answer: "mustn't", explanation: 'Está prohibido.' }
        : { correct: true, answer: 'has to', explanation: 'Con she, has to.' },
    );
  });

  it('corrects each exercise with its explanation and shows the score', async () => {
    renderTopic();
    await screen.findByText('Exercise 1 of 2');
    // La forma de cada regla va destacada y la explicación, al lado.
    expect(screen.getByText('mustn’t')).toBeInTheDocument();
    expect(screen.getByText('está prohibido.')).toBeInTheDocument();

    await answerBoth();

    expect(submitGrammarAttempt).not.toHaveBeenCalled();
    expect(screen.getByText(/to keep your best score/i)).toBeInTheDocument();
    expect(fetchGrammarTopic).toHaveBeenCalledWith('obligation', 'EASY', 0, expect.any(Array));
    // Con 1 de 2 (sin dos estrellas): qué faltaba, los fallos con su porqué y repetir primero.
    expect(screen.getByText(/You need 2 out of 2 to pass Easy 1/)).toBeInTheDocument();
    const mistakes = screen.getByRole('region', { name: 'Your mistakes' });
    expect(within(mistakes).getByText("Answer: mustn't")).toBeInTheDocument();
    expect(within(mistakes).getByText('Está prohibido.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toHaveClass('button-primary');
    click('Try again');
    expect(await screen.findByText('Exercise 1 of 2')).toBeInTheDocument();
    // Cada ronda nueva se pide al servidor: salen otros ejercicios al azar.
    expect(fetchGrammarTopic).toHaveBeenCalledTimes(2);
  });

  it('keeps the next levels locked until two stars in the one before', async () => {
    signIn();
    renderTopic();
    await screen.findByText('Exercise 1 of 2');

    expect(screen.getByRole('button', { name: /^Easy/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /^Medium/ })).toBeDisabled();
  });

  it('hides a locked round even when it loaded before the session came back', async () => {
    renderTopic('/grammar/obligation?level=medium');
    await screen.findByText('Exercise 1 of 2');

    act(() => signIn());

    expect(await screen.findByText(/Pass every step of Easy to unlock Medium/)).toBeInTheDocument();
    expect(screen.queryByText('Exercise 1 of 2')).not.toBeInTheDocument();
  });

  it('opens the level the user is working on and asks for that level', async () => {
    signIn();
    vi.mocked(fetchGrammarTopics).mockResolvedValue(summary(2));
    renderTopic();
    await screen.findByText('Exercise 1 of 2');

    expect(fetchGrammarTopic).toHaveBeenCalledWith('obligation', 'MEDIUM', 0, expect.any(Array));
    expect(screen.getByRole('button', { name: /^Medium/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers the next level after a good round', async () => {
    vi.mocked(checkGrammarExercise).mockResolvedValue({
      correct: true,
      answer: 'x',
      explanation: 'Bien.',
    });
    renderTopic('/grammar/obligation?level=easy');
    await screen.findByText('Exercise 1 of 2');

    click("mustn't");
    fireEvent.click(await screen.findByRole('button', { name: /next/i }));
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: 'has to' } });
    click('Check');
    fireEvent.click(await screen.findByRole('button', { name: /see my result/i }));
    click('Next level: Medium');

    expect(await screen.findByText('Exercise 1 of 2')).toBeInTheDocument();
    expect(fetchGrammarTopic).toHaveBeenLastCalledWith(
      'obligation',
      'MEDIUM',
      0,
      expect.any(Array),
    );
  });

  it('saves the answers of a signed-in user and shows the best score', async () => {
    signIn();
    // Tras guardar, Easy ya está dominado: la página no debe saltar sola a Medium. La lista con
    // Easy dominado solo existe después de guardar; antes, "sin nota" (si se preparase de antemano
    // como segunda respuesta, una recarga temprana de la lista podía llevársela con el ordenador
    // cargado y la prueba fallaba a veces).
    vi.mocked(fetchGrammarTopics).mockResolvedValue(summary(null));
    vi.mocked(submitGrammarAttempt).mockImplementation(async () => {
      vi.mocked(fetchGrammarTopics).mockResolvedValue(summary(2));
      return { correct: 1, total: 2, bestCorrect: 2 };
    });
    renderTopic();
    await screen.findByText('Exercise 1 of 2');

    await answerBoth();

    expect(await screen.findByText('Your best score in Easy 1: 2/2')).toBeInTheDocument();
    expect(submitGrammarAttempt).toHaveBeenCalledWith('obligation', 'EASY', 0, [
      { index: 4, answer: "don't have to" },
      { index: 7, answer: 'Has  to' },
    ]);
    await waitFor(() => expect(vi.mocked(fetchGrammarTopics).mock.calls.length).toBeGreaterThan(1));
    expect(screen.getByText('You got 1 out of 2')).toBeInTheDocument();
    expect(fetchGrammarTopic).toHaveBeenCalledTimes(1);
  });
});
