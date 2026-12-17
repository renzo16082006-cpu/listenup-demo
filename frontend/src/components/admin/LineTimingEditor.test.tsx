import { fireEvent, render, screen } from '@testing-library/react';
import { forwardRef, useImperativeHandle } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminClip } from '../../types/clip';
import LineTimingEditor from './LineTimingEditor';

const playerPlay = vi.fn();
let playerTime = 0;

// El reproductor real necesita YouTube; aquí basta con saber qué trozo recibe y que suena.
vi.mock('../YouTubeClipPlayer', () => ({
  default: forwardRef(function FakePlayer(
    props: { segment?: { start: number; end: number } },
    ref,
  ) {
    useImperativeHandle(ref, () => ({ play: playerPlay, currentTime: () => playerTime }));
    return (
      <div data-testid="player">
        {props.segment?.start}-{props.segment?.end}
      </div>
    );
  }),
}));

const CLIP: AdminClip = {
  id: 7,
  collectionId: 2,
  collectionName: 'Everyday phrases',
  title: null,
  youtubeVideoId: 'aB3_dE-6789',
  startSeconds: 10,
  endSeconds: 15,
  transcript: 'I agree, really.',
  level: 'B2',
  accent: 'US',
  sourceName: 'Test channel',
  sourceUrl: 'https://example.com/video',
  demo: false,
  timingReviewed: false,
  hints: ['agree'],
  lines: [
    { startSeconds: 10, endSeconds: null, text: 'I agree,' },
    { startSeconds: 12, endSeconds: null, text: 'really.' },
  ],
};

function renderEditor() {
  const onSubmit = vi.fn();
  render(
    <LineTimingEditor
      clip={CLIP}
      videoId="aB3_dE-6789"
      error={null}
      isSaving={false}
      onSubmit={onSubmit}
      onCancel={vi.fn()}
    />,
  );
  return { onSubmit };
}

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

describe('LineTimingEditor', () => {
  beforeEach(() => playerPlay.mockClear());

  it('plays only the chosen line, with the usual margin while its end is automatic', () => {
    renderEditor();
    expect(screen.getByTestId('player')).toHaveTextContent('10-13.5');

    click('Play line 2');

    expect(screen.getByTestId('player')).toHaveTextContent('12-16.5');
    expect(playerPlay).toHaveBeenCalledTimes(1);
  });

  it('moves the start and the end of a line and plays it again after each change', () => {
    renderEditor();

    click('Line 2 end −0.5 s');
    click('Line 2 end +0.1 s');
    click('Line 2 start +0.1 s');

    expect(screen.getByTestId('player')).toHaveTextContent('12.1-16.1');
    expect(playerPlay).toHaveBeenCalledTimes(3);
  });

  it('saves the adjusted lines, leaves untouched ends automatic and stretches the clip', () => {
    const { onSubmit } = renderEditor();
    click('Line 1 start +0.5 s');
    click('Line 2 end −0.5 s');

    click('Save timings');

    expect(onSubmit).toHaveBeenCalledWith({
      collectionId: 2,
      title: null,
      youtubeUrl: 'https://www.youtube.com/watch?v=aB3_dE-6789',
      startSeconds: 10.5,
      endSeconds: 16,
      transcript: 'I agree, really.',
      level: 'B2',
      accent: 'US',
      sourceName: 'Test channel',
      sourceUrl: 'https://example.com/video',
      demo: false,
      timingReviewed: false,
      hints: ['agree'],
      lines: [
        { startSeconds: 10.5, endSeconds: null, text: 'I agree,' },
        { startSeconds: 12, endSeconds: 16, text: 'really.' },
      ],
    });
  });

  it('marks the end of each line while the whole scene plays', () => {
    const { onSubmit } = renderEditor();

    click('Mark while listening');
    // Suena la escena entera (con 1 s de margen tras la última línea).
    expect(screen.getByTestId('player')).toHaveTextContent('10-17.5');
    expect(playerPlay).toHaveBeenCalledTimes(1);

    playerTime = 11.63;
    click('Line 1 ends now');
    playerTime = 13.9;
    click('Line 2 ends now');
    expect(screen.queryByRole('button', { name: /ends now/ })).not.toBeInTheDocument();

    click('Save timings');
    expect(onSubmit.mock.calls[0][0].lines).toEqual([
      { startSeconds: 10, endSeconds: 11.63, text: 'I agree,' },
      { startSeconds: 11.63, endSeconds: 13.9, text: 'really.' },
    ]);
  });

  it('marks the clip as reviewed when all lines sound right', () => {
    const { onSubmit } = renderEditor();

    fireEvent.click(screen.getByLabelText(/mark this clip as reviewed/i));
    click('Save timings');

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ timingReviewed: true }));
  });
});
