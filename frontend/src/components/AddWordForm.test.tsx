import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addWord } from '../api/vocabulary';
import AddWordForm from './AddWordForm';

vi.mock('../api/vocabulary');

function renderForm() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AddWordForm />
    </QueryClientProvider>,
  );
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe('AddWordForm', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('adds a word with its translation and clears the form', async () => {
    vi.mocked(addWord).mockResolvedValue({} as never);
    renderForm();

    fill('English', '  give up ');
    fill('Spanish', 'rendirse');
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText(/added/i)).toBeInTheDocument();
    expect(addWord).toHaveBeenCalledWith({
      word: 'give up',
      translation: 'rendirse',
      exampleSentence: undefined,
    });
    expect(screen.getByLabelText('English')).toHaveValue('');
  });

  it('explains what a word can be before sending a sentence', () => {
    renderForm();

    fill('English', 'this is a whole sentence');
    fill('Spanish', 'una frase');
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/up to 4 words/);
    expect(addWord).not.toHaveBeenCalled();
  });
});
