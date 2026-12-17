import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import VoiceClipPlayer from './VoiceClipPlayer';

type FakeUtterance = { text: string; lang: string; rate: number; onend?: () => void };

/** La voz del navegador, de mentira: cada frase "termina" en cuanto se pide. */
function fakeSpeech() {
  const speak = vi.fn((utterance: FakeUtterance) => utterance.onend?.());
  vi.stubGlobal('speechSynthesis', { speak, cancel: vi.fn(), getVoices: () => [] });
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      text: string;
      lang = '';
      rate = 1;
      onend?: () => void;
      constructor(text: string) {
        this.text = text;
      }
    },
  );
  return speak;
}

describe('VoiceClipPlayer', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads the line aloud with the voice of its accent and counts the replays', () => {
    const speak = fakeSpeech();
    const onReplay = vi.fn();
    render(<VoiceClipPlayer text="Have you seen my keys?" accent="UK" onReplay={onReplay} />);

    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(speak.mock.calls[0][0]).toMatchObject({ text: 'Have you seen my keys?', lang: 'en-GB' });
    expect(onReplay).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    expect(onReplay).toHaveBeenCalledTimes(1);
  });

  it('can slow the voice down', () => {
    const speak = fakeSpeech();
    render(<VoiceClipPlayer text="Small, please." accent="US" />);

    fireEvent.click(screen.getByRole('button', { name: /change speed/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));

    expect(speak.mock.calls[0][0].lang).toBe('en-US');
    expect(speak.mock.calls[0][0].rate).toBeLessThan(0.75);
  });
});
