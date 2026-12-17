import { describe, expect, it } from 'vitest';
import type { Difficulty, GrammarLevelSummary, GrammarTopicSummary } from '../types/grammar';
import {
  groupTopics,
  isUnlocked,
  levelStars,
  nextGrammarTopic,
  nextStep,
  parseRule,
  splitAtGap,
  starCount,
  stepUnlocked,
  suggestedLevel,
} from './grammar';

/** Nota sobre 10 de cada paso (`null` = sin hacer). */
type Steps = (number | null)[];
const NONE: Steps = [null, null, null];

/** Los tres niveles, cada uno con sus pasos y la mejor nota de cada paso. */
const levels = (easy: Steps, medium: Steps = NONE, hard: Steps = NONE) =>
  (['EASY', 'MEDIUM', 'HARD'] as Difficulty[]).map((level, position): GrammarLevelSummary => ({
    level,
    exerciseCount: 30,
    steps: [easy, medium, hard][position].map((best) => ({
      size: 10,
      bestCorrect: best,
      total: best === null ? null : 10,
    })),
  }));

const topic = (slug: string, group = 'Verb tenses', scores = levels(NONE)) =>
  ({ slug, group, title: slug, summary: '', levels: scores }) satisfies GrammarTopicSummary;

describe('splitAtGap', () => {
  it('splits the sentence around the gap', () => {
    expect(splitAtGap('You ___ tell anyone.')).toEqual(['You ', ' tell anyone.']);
    expect(splitAtGap('___ I come in?')).toEqual(['', ' I come in?']);
  });
});

describe('groupTopics', () => {
  it('keeps the server order of groups and of topics inside each group', () => {
    const groups = groupTopics([
      topic('present', 'Verb tenses'),
      topic('must', 'Modal verbs'),
      topic('past', 'Verb tenses'),
    ]);

    expect(groups.map(([group, list]) => [group, list.map((t) => t.slug)])).toEqual([
      ['Verb tenses', ['present', 'past']],
      ['Modal verbs', ['must']],
    ]);
  });
});

describe('levels and steps', () => {
  it('gives stars from 50, 80 (a pass) and 90 per cent', () => {
    expect([0.4, 0.5, 0.79, 0.8, 0.9].map(starCount)).toEqual([0, 1, 1, 2, 3]);
  });

  it('opens a step with 8 out of 10 in the one before', () => {
    const [easy] = levels([7, null, null]);
    expect([0, 1, 2].map((step) => stepUnlocked(easy, step))).toEqual([true, false, false]);
    const [passed] = levels([8, 5, null]);
    expect([0, 1, 2].map((step) => stepUnlocked(passed, step))).toEqual([true, true, false]);
    expect(nextStep(passed)).toBe(1);
    expect(levelStars(passed)).toBe(1);
  });

  it('opens a level only with every step of the one before passed', () => {
    expect([0, 1, 2].map((position) => isUnlocked(levels([9, 9, 7]), position))).toEqual([
      true,
      false,
      false,
    ]);
    expect([0, 1, 2].map((position) => isUnlocked(levels([9, 9, 8]), position))).toEqual([
      true,
      true,
      false,
    ]);
  });

  it('opens a topic on the first open level not finished yet', () => {
    expect(suggestedLevel(levels(NONE))).toBe('EASY');
    expect(suggestedLevel(levels([9, 9, null]))).toBe('EASY');
    expect(suggestedLevel(levels([9, 9, 9], [2, null, null]))).toBe('MEDIUM');
    expect(suggestedLevel(levels([9, 9, 9], [9, 9, 9], [9, 9, 9]))).toBe('HARD');
  });
});

describe('nextGrammarTopic', () => {
  it('goes through every topic in Easy before Medium', () => {
    const done: Steps = [9, 9, 9];
    const topics = [topic('a', 'G', levels(done)), topic('b', 'G', levels([9, 7, null]))];
    expect(nextGrammarTopic(topics)?.slug).toBe('b');

    topics[1] = topic('b', 'G', levels(done));
    expect(nextGrammarTopic(topics)?.slug).toBe('a');
  });

  it('suggests nothing when every topic is finished in Hard', () => {
    const done: Steps = [10, 8, 9];
    expect(nextGrammarTopic([topic('a', 'G', levels(done, done, done))])).toBeUndefined();
  });
});

describe('parseRule', () => {
  it('splits the form, the explanation with highlights and the examples', () => {
    const rule = parseRule(
      'Present simple: con **he, she, it** lleva **-s**. || She **works** here. || It **rains** a lot.',
    );
    expect(rule.title).toBe('Present simple');
    expect(rule.text).toEqual([
      { text: 'con ', style: 'plain' },
      { text: 'he, she, it', style: 'strong' },
      { text: ' lleva ', style: 'plain' },
      { text: '-s', style: 'strong' },
      { text: '.', style: 'plain' },
    ]);
    expect(rule.examples).toHaveLength(2);
    expect(rule.examples[0][1]).toEqual({ text: 'works', style: 'strong' });
  });

  it('marks wrong forms to show them crossed out', () => {
    expect(parseRule('Want: **want** (no ~~wanting~~)').text).toEqual([
      { text: 'want', style: 'strong' },
      { text: ' (no ', style: 'plain' },
      { text: 'wanting', style: 'wrong' },
      { text: ')', style: 'plain' },
    ]);
  });

  it('keeps a long sentence before the colon as normal text', () => {
    const rule = parseRule(
      'Palabras pista que indican que algo pasa ahora mismo o estos días: now, look!',
    );
    expect(rule.title).toBeNull();
    expect(rule.examples).toEqual([]);
  });
});
