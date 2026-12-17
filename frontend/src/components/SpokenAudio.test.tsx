import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SpokenAudio from './SpokenAudio';

const LINES = [
  { speaker: 'A', text: 'Shall we meet at seven?' },
  { speaker: 'B', text: 'It starts at quarter to eight now.' },
];

/** La voz del navegador, de mentira: cada frase "termina" en cuanto se pide. */
function fakeSpeech() {
  const speak = vi.fn((utterance: { onend?: () => void }) => utterance.onend?.());
  vi.stubGlobal('speechSynthesis', {
    speak,
    cancel: vi.fn(),
    getVoices: () => [],
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      text: string;
      pitch = 1;
      onend?: () => void;
      constructor(text: string) {
        this.text = text;
      }
    },
  );
  return speak;
}

describe('SpokenAudio', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads every line aloud and lets you listen twice, like the exam', () => {
    const speak = fakeSpeech();
    render(<SpokenAudio lines={LINES} showTranscript={false} />);

    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(speak).toHaveBeenCalledTimes(2);
    expect(screen.getByText('1 play left')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Play again' }));
    expect(screen.getByRole('button', { name: 'Play again' })).toBeDisabled();
    expect(screen.queryByText('Transcript')).not.toBeInTheDocument();
  });

  it('gives each person a different pitch when the browser has fewer voices than people', () => {
    const speak = fakeSpeech();
    render(
      <SpokenAudio
        lines={[...LINES, { speaker: '3', text: 'I started running last year.' }]}
        showTranscript={false}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    const pitches = speak.mock.calls.map(([utterance]) => (utterance as { pitch: number }).pitch);
    expect(pitches).toEqual([1, 1.3, 0.8]);
  });

  it('shows the transcript after the part is checked', () => {
    fakeSpeech();
    render(<SpokenAudio lines={LINES} showTranscript />);

    expect(screen.getByText('Transcript')).toBeInTheDocument();
    expect(screen.getByText('It starts at quarter to eight now.')).toBeInTheDocument();
  });
});
