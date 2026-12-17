import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { GrammarExercise } from '../types/grammar';
import ExerciseCard from './ExerciseCard';

function renderCard(exercise: GrammarExercise, onCheck = vi.fn()) {
  render(
    <ExerciseCard
      exercise={exercise}
      number={1}
      total={10}
      chosen={null}
      result={undefined}
      checking={false}
      onCheck={onCheck}
      onNext={vi.fn()}
    />,
  );
  return onCheck;
}

describe('ExerciseCard', () => {
  it('builds a sentence by tapping the words and lets the user take one back', () => {
    const onCheck = renderCard({
      index: 0,
      type: 'ORDER',
      sentence: 'Put the words in order.',
      options: ['called', 'should', 'You', 'have'],
    });
    const words = within(screen.getByRole('group', { name: 'Words' }));

    expect(screen.getByText('Put the words in order')).toBeInTheDocument();
    for (const word of ['You', 'should', 'called']) {
      fireEvent.click(words.getByRole('button', { name: word }));
    }
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();
    // Se quita "called" y se pone en su sitio.
    fireEvent.click(
      within(screen.getByLabelText('Your sentence')).getByRole('button', { name: 'called' }),
    );
    fireEvent.click(words.getByRole('button', { name: 'have' }));
    fireEvent.click(words.getByRole('button', { name: 'called' }));
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(onCheck).toHaveBeenCalledWith('You should have called');
  });

  it('answers a find-the-mistake exercise with the word tapped, without its punctuation', () => {
    const onCheck = renderCard({
      index: 0,
      type: 'ERROR',
      sentence: 'You must to go.',
      options: null,
    });

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Sentence' })).getByRole('button', { name: 'go.' }),
    );

    expect(onCheck).toHaveBeenCalledWith('go');
  });

  it('chooses an option with the number keys', () => {
    const onCheck = renderCard({
      index: 0,
      type: 'CHOICE',
      sentence: 'You ___ smoke here.',
      options: ["mustn't", "don't have to", 'should'],
    });

    fireEvent.keyDown(window, { key: '2' });

    expect(onCheck).toHaveBeenCalledWith("don't have to");
  });

  it('fills every gap and sends the words separated by a slash', () => {
    const onCheck = renderCard({
      index: 0,
      type: 'TYPE',
      sentence: 'If I ___ (know), I ___ (go).',
      options: null,
    });
    const check = screen.getByRole('button', { name: 'Check' });

    fireEvent.change(screen.getByLabelText('Gap 1'), { target: { value: 'had known ' } });
    expect(check).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Gap 2'), { target: { value: 'would have gone' } });
    fireEvent.click(check);

    expect(onCheck).toHaveBeenCalledWith('had known / would have gone');
  });

  it('rewrites the whole sentence', () => {
    const onCheck = renderCard({
      index: 0,
      type: 'REWRITE',
      sentence: 'Someone has stolen my bike. (Start with: My bike…)',
      options: null,
    });

    expect(screen.getByText('Rewrite the sentence')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Your answer'), {
      target: { value: 'My bike has been stolen.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));

    expect(onCheck).toHaveBeenCalledWith('My bike has been stolen.');
  });

  it('picks the correct sentence with a number key', () => {
    const onCheck = renderCard({
      index: 0,
      type: 'PICK',
      sentence: 'Which sentence is correct?',
      options: ['I seen it.', 'I saw it.'],
    });

    fireEvent.keyDown(window, { key: '2' });

    expect(onCheck).toHaveBeenCalledWith('I saw it.');
  });

  it('matches each beginning with an ending and sends the endings in order', () => {
    const onCheck = renderCard({
      index: 0,
      type: 'MATCH',
      sentence: 'Match the beginnings with their endings.',
      options: ["You mustn't", 'You should'],
      matches: ['see a doctor.', 'smoke here.'],
    });
    const check = screen.getByRole('button', { name: 'Check' });

    fireEvent.change(screen.getByLabelText('Ending for “You should”'), {
      target: { value: 'see a doctor.' },
    });
    expect(check).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Ending for “You mustn't”"), {
      target: { value: 'smoke here.' },
    });
    fireEvent.click(check);

    expect(onCheck).toHaveBeenCalledWith('smoke here. | see a doctor.');
  });
});
