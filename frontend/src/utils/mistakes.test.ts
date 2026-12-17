import { describe, expect, it } from 'vitest';
import type { Mistake } from '../types/mistakes';
import { grammarTopicFor, grammarTopicsIn, mistakesByTopic, topConfusions } from './mistakes';

const mistake = (over: Partial<Mistake>): Mistake => ({
  id: 1,
  source: 'GRAMMAR',
  topic: 'do-does',
  topicTitle: 'Do, does',
  prompt: 'He ___ football.',
  lastAnswer: 'play',
  expected: 'plays',
  timesWrong: 1,
  lastWrongAt: '2026-11-25T10:00:00Z',
  nextReviewAt: '2026-11-26T10:00:00Z',
  mastered: false,
  ...over,
});

describe('mistakes', () => {
  it('adds up the same confusion from grammar and dictation, most repeated first', () => {
    const confusions = topConfusions([
      mistake({ lastAnswer: 'make', expected: 'makes', timesWrong: 2 }),
      mistake({ source: 'DICTATION', topic: '7', lastAnswer: 'Make', expected: 'makes.' }),
      mistake({ lastAnswer: 'do', expected: 'does' }),
      mistake({ lastAnswer: '(no answer)', expected: 'does' }),
      mistake({ lastAnswer: 'a very long answer here', expected: 'does' }),
    ]);

    expect(confusions).toEqual([
      { wrote: 'make', right: 'makes', times: 3 },
      { wrote: 'do', right: 'does', times: 1 },
    ]);
  });

  it('groups by topic and puts where you fail most first', () => {
    const topics = mistakesByTopic([
      mistake({ topic: 'to-be', topicTitle: 'To be' }),
      mistake({ timesWrong: 3 }),
      mistake({ mastered: true }),
    ]);

    expect(topics.map((topic) => [topic.topic, topic.times, topic.count, topic.learned])).toEqual([
      ['do-does', 4, 2, 1],
      ['to-be', 1, 1, 0],
    ]);
  });

  it('finds the grammar topic behind a wrong word', () => {
    expect(grammarTopicFor('make', 'makes')).toBe('do-does');
    expect(grammarTopicFor('watch', 'watches')).toBe('do-does');
    expect(grammarTopicFor('do', 'does')).toBe('do-does');
    expect(grammarTopicFor('is', 'are')).toBe('to-be');
    expect(grammarTopicFor('play', 'played')).toBe('past-simple-did');
    expect(grammarTopicFor('in', 'on')).toBe('prepositions-time-place');
    expect(grammarTopicFor('then', 'than')).toBe('commonly-confused-words');
    expect(grammarTopicFor('house', 'horse')).toBeNull();
  });

  it('lists each grammar topic behind the wrong words of a scene once', () => {
    expect(
      grammarTopicsIn([
        { text: 'make', expected: 'makes', status: 'WRONG' },
        { text: 'house', expected: 'horse', status: 'MISSPELLED' },
        { text: 'is', expected: 'are', status: 'WRONG' },
        { text: 'do', expected: 'does', status: 'WRONG' },
        { text: 'play', expected: 'played', status: 'CORRECT' },
        { expected: 'did', status: 'MISSING' },
      ]),
    ).toEqual(['do-does', 'to-be']);
  });
});
