import { describe, expect, it } from 'vitest';
import type { VocabularyEntry } from '../types/user';
import { groupByLetter, splitAroundWord } from './vocabulary';

const entry = (word: string) => ({ id: word.length, word }) as VocabularyEntry;

describe('groupByLetter', () => {
  it('sorts the words and groups them by their first letter', () => {
    const groups = groupByLetter([entry('couch'), entry('agree'), entry('Can'), entry('ask')]);

    expect(groups.map(([letter, list]) => [letter, list.map((e) => e.word)])).toEqual([
      ['A', ['agree', 'ask']],
      ['C', ['Can', 'couch']],
    ]);
  });
});

describe('splitAroundWord', () => {
  it('marks the whole word, ignoring case', () => {
    expect(splitAroundWord('Agree? I agree, really.', 'agree')).toEqual([
      '',
      'Agree',
      '? I ',
      'agree',
      ', really.',
    ]);
  });

  it('does not mark the word inside another word', () => {
    expect(splitAroundWord('They disagree.', 'agree')).toEqual(['They disagree.']);
  });
});
