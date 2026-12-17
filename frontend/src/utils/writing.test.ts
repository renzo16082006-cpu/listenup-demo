import { describe, expect, it } from 'vitest';
import { checkWriting, countWords, type WritingTask } from './writing';

const EMAIL: WritingTask = {
  minWords: 20,
  maxWords: 140,
  letter: true,
  startsWith: null,
  model: '',
  notes: [
    { text: 'Brilliant!', keywords: ['great', 'happy'] },
    { text: 'Suggest an activity', keywords: ['we could', 'hiking'] },
  ],
};

const byLabel = (text: string, task: WritingTask) =>
  Object.fromEntries(checkWriting(text, task).map((check) => [check.label, check.ok]));

describe('checkWriting', () => {
  it('passes an email with greeting, closing, every note, linkers and paragraphs', () => {
    const email =
      "Hi Alex,\n\nThat's great news! I'm so happy because you can come.\n\nWe could go hiking, but it might rain, so bring a coat. Then we can relax.\n\nLove,\nSara";

    expect(Object.values(byLabel(email, EMAIL)).every(Boolean)).toBe(true);
  });

  it('says what is missing', () => {
    const checks = byLabel('Alex, it will be fun and we will eat pizza and watch films.', EMAIL);

    expect(checks.Greeting).toBe(false);
    expect(checks.Closing).toBe(false);
    expect(checks['Brilliant!']).toBe(false);
    expect(checks['Suggest an activity']).toBe(false);
    expect(checks['Linking words']).toBe(false);
    expect(checks.Paragraphs).toBe(false);
    expect(checks.Length).toBe(false);
  });

  it('uses the linkers and the paragraphs of the level when the task gives them', () => {
    const essay = {
      ...EMAIL,
      letter: false,
      notes: [],
      minParagraphs: 3,
      linkers: ['however', 'whereas', 'in conclusion'],
    };
    const text = 'Cities are busy, but fun.\n\nThe country is quiet, so it is calm.';

    expect(byLabel(text, essay)['Linking words']).toBe(false);
    expect(byLabel(text, essay).Paragraphs).toBe(false);
    const better =
      'Cities are busy. However, they are fun.\n\nThe country is calm, whereas cities are loud.\n\nIn conclusion, both are good.';
    expect(byLabel(better, essay)['Linking words']).toBe(true);
    expect(byLabel(better, essay).Paragraphs).toBe(true);
    // Respuestas de pocas palabras (Aptis Part 1): sin conectores que mirar.
    expect(byLabel('Pasta', { ...essay, linkers: [] })).not.toHaveProperty('Linking words');
  });

  it('checks that a story starts with the given sentence, ignoring curly apostrophes', () => {
    const story = { ...EMAIL, letter: false, notes: [], startsWith: "He couldn't believe it." };

    expect(
      byLabel('He couldn’t believe it. Then...', story)['Starts with the given sentence'],
    ).toBe(true);
    expect(byLabel('One day he saw it.', story)['Starts with the given sentence']).toBe(false);
  });

  it('counts words and does not take "so" from inside "also"', () => {
    expect(countWords('  one two\nthree  ')).toBe(3);
    const checks = checkWriting('also also also', EMAIL).find(
      (check) => check.label === 'Linking words',
    );
    expect(checks?.detail).toBe('You used: also. Try to use at least 3 different ones.');
  });
});
