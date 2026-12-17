import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { checkMockPart, fetchMockPaper, saveMockResult } from '../api/mockExams';
import { setSession } from '../api/session';
import MockPaperPage from './MockPaper';

vi.mock('../api/mockExams');

describe('MockPaper', () => {
  it('goes part by part, corrects each one with the answer and why, and gives the score', async () => {
    setSession({
      accessToken: 'token',
      user: { id: 'u1', email: 'ana@example.com', displayName: 'Ana', role: 'USER' },
    });
    vi.mocked(fetchMockPaper).mockResolvedValue({
      id: 'reading',
      title: 'Reading',
      minutes: 45,
      passMark: 0.7,
      levels: [],
      parts: [
        {
          id: 'part1',
          title: 'Part 1',
          instructions: 'Choose the correct answer.',
          passage: null,
          choices: null,
          items: [
            {
              id: 'r1',
              type: 'CHOICE',
              prompt: 'SHOP CLOSED',
              options: ['Open', 'Closed'],
              points: 1,
            },
          ],
        },
        {
          id: 'part6',
          title: 'Part 6',
          instructions: 'Write one word.',
          passage: 'Thanks (27) ____ your message!',
          choices: null,
          items: [{ id: 'r27', type: 'WORD', prompt: '27', options: null, points: 1 }],
        },
      ],
    });
    vi.mocked(checkMockPart)
      .mockResolvedValueOnce([
        {
          id: 'r1',
          correct: true,
          answer: 'Closed',
          explanation: 'Cerrado.',
          explanationEn: 'Shut.',
          points: 1,
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 'r27',
          correct: false,
          answer: 'for',
          explanation: 'Thanks for.',
          explanationEn: 'Thanks for.',
          points: 0,
        },
      ]);
    renderPaper('/exams/b1-preliminary/reading');

    fireEvent.click(await screen.findByRole('radio', { name: 'Closed' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check this part' }));
    expect(await screen.findByText('1 / 1 right')).toBeInTheDocument();
    expect(checkMockPart).toHaveBeenCalledWith('b1-preliminary', 'reading', 'part1', {
      r1: 'Closed',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next part' }));
    fireEvent.change(screen.getByLabelText('Answer to gap 27'), { target: { value: 'of' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check this part' }));
    expect(await screen.findByText('Answer: for')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'See my result' }));
    expect(screen.getByRole('heading', { name: 'You got 1 out of 2' })).toBeInTheDocument();
    // La nota se guarda una sola vez, para verla en Progress.
    await vi.waitFor(() => expect(saveMockResult).toHaveBeenCalledOnce());
    expect(saveMockResult).toHaveBeenCalledWith('b1-preliminary', 'reading', 1);
  });

  it('shows the word in capitals and scores the key word transformations with 2 marks', async () => {
    vi.mocked(fetchMockPaper).mockResolvedValue({
      id: 'reading',
      title: 'Reading and Use of English',
      minutes: 75,
      passMark: 0.6,
      levels: [
        { from: 0, label: 'Below B1' },
        { from: 0.6, label: 'B2' },
      ],
      parts: [
        {
          id: 'part3',
          title: 'Part 3',
          instructions: 'Use the word in capitals.',
          passage: 'A day without a screen seems almost (17) ____.',
          choices: null,
          items: [
            {
              id: 'r17',
              type: 'WORD',
              prompt: '17',
              options: null,
              keyword: 'POSSIBLE',
              points: 1,
            },
          ],
        },
        {
          id: 'part4',
          title: 'Part 4',
          instructions: 'Use between two and five words.',
          passage: null,
          choices: null,
          items: [
            {
              id: 'r29',
              type: 'TRANSFORMATION',
              prompt: 'Sara regrets not studying harder.',
              options: null,
              keyword: 'WISHES',
              sentence: 'Sara ____ harder.',
              points: 2,
            },
          ],
        },
      ],
    });
    vi.mocked(checkMockPart)
      .mockResolvedValueOnce([
        {
          id: 'r17',
          correct: false,
          answer: 'impossible',
          explanation: 'Im-.',
          explanationEn: 'Im-.',
          points: 0,
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 'r29',
          correct: true,
          answer: 'wishes she had studied',
          explanation: 'Wish + past perfect.',
          explanationEn: 'Wish + past perfect.',
          points: 2,
        },
      ]);
    renderPaper('/exams/b2-first/reading');

    fireEvent.change(await screen.findByLabelText('Answer to gap 17, from POSSIBLE'), {
      target: { value: 'possible' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check this part' }));
    expect(await screen.findByText('Answer: impossible')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next part' }));
    expect(screen.getByText('WISHES')).toBeInTheDocument();
    const words = screen.getByLabelText('Words for the gap in: Sara ____ harder.');
    fireEvent.change(words, { target: { value: "wishes she'd studied" } });
    // Una contracción cuenta como dos palabras, como en Cambridge.
    expect(screen.getByText('4 of 2–5 words · 2 marks')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Check this part' }));
    expect(await screen.findByText('1 / 1 right · 2 / 2 marks')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'See my result' }));
    // 2 de 3 puntos: con el 60 % del B2 First, aprobado.
    expect(screen.getByRole('heading', { name: 'You got 2 out of 3' })).toBeInTheDocument();
    expect(screen.getByText('That is a pass level for this paper. Well done!')).toBeInTheDocument();
    expect(screen.getByText(/Estimated level: B2/)).toBeInTheDocument();
    // Los fallos, juntos al final con la respuesta y el porqué.
    expect(screen.getByRole('heading', { name: 'Your mistakes (1)' })).toBeInTheDocument();
    expect(screen.getByText('Part 3 · Question 17')).toBeInTheDocument();
    await vi.waitFor(() => expect(saveMockResult).toHaveBeenCalledWith('b2-first', 'reading', 2));
  });
});

describe('MockPaper in exam mode', () => {
  it('shows no answers until the end of the paper', async () => {
    vi.mocked(fetchMockPaper).mockResolvedValue({
      id: 'reading',
      title: 'Reading',
      minutes: 45,
      passMark: 0.7,
      levels: [],
      parts: [
        {
          id: 'part1',
          title: 'Part 1',
          instructions: 'Choose.',
          passage: null,
          choices: null,
          items: [
            { id: 'r1', type: 'CHOICE', prompt: 'SHOP', options: ['Open', 'Closed'], points: 1 },
          ],
        },
      ],
    });
    vi.mocked(checkMockPart).mockResolvedValueOnce([
      {
        id: 'r1',
        correct: false,
        answer: 'Closed',
        explanation: 'Cerrado.',
        explanationEn: 'Shut.',
        points: 0,
      },
    ]);
    renderPaper('/exams/b1-preliminary/reading');

    fireEvent.click(await screen.findByLabelText('Exam mode: see the answers only at the end'));
    fireEvent.click(screen.getByRole('radio', { name: 'Open' }));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));

    // Sin parar en la parte: directo a la nota, con el fallo explicado al final.
    expect(await screen.findByRole('heading', { name: 'You got 0 out of 1' })).toBeInTheDocument();
    expect(screen.getByText('Answer: Closed')).toBeInTheDocument();
  });
});

function renderPaper(path: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/exams/:exam/:paper" element={<MockPaperPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
