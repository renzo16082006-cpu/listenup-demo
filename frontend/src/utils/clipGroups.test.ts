import { describe, expect, it } from 'vitest';
import type { Clip } from '../types/clip';
import { groupByVideo } from './clipGroups';

const clip = (id: number, videoId: string, title: string | null) =>
  ({ id, youtubeVideoId: videoId, title, collectionName: 'Everyday phrases' }) as Clip;

describe('groupByVideo', () => {
  it('puts the scenes of each video together, keeping the order and the scene numbers', () => {
    const groups = groupByVideo([
      clip(1, 'prank', 'At the Café · scene 1'),
      clip(2, 'cake', 'Lost Keys · scene 4'),
      clip(3, 'prank', 'At the Café · scene 2'),
    ]);

    expect(
      groups.map((group) => [group.title, group.scenes.map((s) => [s.clip.id, s.number])]),
    ).toEqual([
      [
        'At the Café',
        [
          [1, 1],
          [3, 2],
        ],
      ],
      ['Lost Keys', [[2, 4]]],
    ]);
  });

  it('uses the series name and the position when a clip has no title', () => {
    const [group] = groupByVideo([clip(1, 'v', null), clip(2, 'v', null)]);

    expect(group.title).toBe('Everyday phrases');
    expect(group.scenes.map((scene) => scene.number)).toEqual([1, 2]);
  });
});
