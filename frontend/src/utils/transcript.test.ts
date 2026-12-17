import { describe, expect, it } from 'vitest';
import { groupIntoScenes, parseTranscript } from './transcript';

describe('parseTranscript', () => {
  it('reads timestamps on their own line with the text below', () => {
    const pasted =
      '0:00\nso in college\n0:03\n3 seconds\nI was a government major\n0:07\nwhich means';

    expect(parseTranscript(pasted)).toEqual([
      { startSeconds: 0, endSeconds: 3, text: 'so in college' },
      { startSeconds: 3, endSeconds: 7, text: 'I was a government major' },
      { startSeconds: 7, endSeconds: undefined, text: 'which means' },
    ]);
  });

  it('reads timestamps and text on the same line', () => {
    const pasted = '00:12 Hello there.\r\n00:15.5 How are you?';

    expect(parseTranscript(pasted)).toEqual([
      { startSeconds: 12, endSeconds: 15.5, text: 'Hello there.' },
      { startSeconds: 15.5, endSeconds: undefined, text: 'How are you?' },
    ]);
  });

  it('understands hours and joins text split over several lines', () => {
    const pasted = '1:02:03\n  the first   part\nand the rest\n\n1:02:10\nnext';

    expect(parseTranscript(pasted)[0]).toEqual({
      startSeconds: 3723,
      endSeconds: 3730,
      text: 'the first part and the rest',
    });
  });

  it('skips empty lines but keeps their time as the end of the previous one', () => {
    const pasted = 'intro without time\n0:01 one\n0:04\n0:09 two';

    expect(parseTranscript(pasted)).toEqual([
      { startSeconds: 1, endSeconds: 4, text: 'one' },
      { startSeconds: 9, endSeconds: undefined, text: 'two' },
    ]);
  });

  it('returns nothing when there are no timestamps', () => {
    expect(parseTranscript('just some text')).toEqual([]);
  });
});

describe('groupIntoScenes', () => {
  const line = (startSeconds: number, endSeconds: number | undefined, text: string) => ({
    startSeconds,
    endSeconds,
    text,
  });

  it('joins consecutive lines into scenes of up to 20 seconds', () => {
    const scenes = groupIntoScenes([
      line(0, 5, 'one'),
      line(5, 12, 'two'),
      line(12, 19, 'three'),
      line(19, 25, 'four'),
      line(25, undefined, 'five'),
    ]);

    expect(scenes.map((scene) => [scene.startSeconds, scene.endSeconds, scene.text])).toEqual([
      [0, 19, 'one two three'],
      [19, undefined, 'four five'],
    ]);
    expect(scenes[0].lines).toHaveLength(3);
  });

  it('keeps a line that is too long on its own', () => {
    const scenes = groupIntoScenes([line(0, 30, 'long'), line(30, 35, 'short')]);

    expect(scenes.map((scene) => scene.text)).toEqual(['long', 'short']);
  });
});
