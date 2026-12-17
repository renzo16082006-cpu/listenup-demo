import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { PLAYBACK_RATES, type PlaybackRate } from '../player/segmentController';
import type { Accent } from '../types/clip';
import { Icon } from './Icon';
import type { ClipPlayerHandle } from './YouTubeClipPlayer';

const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Idioma de la voz según el acento de la escena ("OTHER" usa la voz americana). */
const langOf = (accent: Accent) => (accent === 'UK' ? 'en-GB' : 'en-US');

function voiceFor(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((voice) => voice.lang === lang) ?? voices.find((v) => v.lang.startsWith('en'));
}

type Props = {
  /** La frase que suena ahora (una parte de la escena). */
  text: string;
  accent: Accent;
  /** Se llama cada vez que el usuario vuelve a escuchar la frase (no en la primera escucha). */
  onReplay?: () => void;
};

/**
 * Reproductor de una escena de voz: la voz del navegador lee la frase de la parte en la que se está.
 * Mismos controles que el vídeo (Play / Replay y velocidad) salvo "Back 2 s", que con una voz
 * sintética no tiene sentido.
 */
const VoiceClipPlayer = forwardRef<ClipPlayerHandle, Props>(function VoiceClipPlayer(
  { text, accent, onReplay },
  ref,
) {
  const [playedText, setPlayedText] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [rate, setRate] = useState<PlaybackRate>(1);
  const hasPlayed = playedText === text;

  // Al cambiar de parte o salir de la página, que no siga hablando.
  useEffect(
    () => () => {
      if (canSpeak()) window.speechSynthesis.cancel();
    },
    [text],
  );

  function play() {
    if (!canSpeak()) {
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langOf(accent);
    const voice = voiceFor(utterance.lang);
    if (voice) utterance.voice = voice;
    utterance.rate = rate * 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
    if (hasPlayed) {
      onReplay?.();
    }
    setPlayedText(text);
  }

  function slowDown() {
    setRate(PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(rate) + 1) % PLAYBACK_RATES.length]);
  }

  useImperativeHandle(ref, () => ({ play, currentTime: () => null }));

  if (!canSpeak()) {
    return (
      <p role="alert" className="text-sm text-red-800">
        This browser can't read the scene aloud. Try Chrome, Edge or Safari.
      </p>
    );
  }

  return (
    <div className="mx-auto flex w-full flex-col gap-3" style={{ maxWidth: 'calc(40vh * 16 / 9)' }}>
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-lg bg-[#0f172a] text-white">
        <Icon name="volume" className={`size-10 ${speaking ? 'animate-pulse' : 'opacity-70'}`} />
        <p className="text-sm text-white/70" aria-live="polite">
          {speaking
            ? 'Listen…'
            : `Read aloud by your browser · ${accent === 'UK' ? 'UK' : 'US'} voice`}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="button button-primary min-w-24" onClick={play}>
          {hasPlayed ? 'Replay' : 'Play'}
        </button>
        <span className="flex-1" />
        <button
          type="button"
          className="button"
          aria-label={`Speed ${rate}×. Change speed`}
          onClick={slowDown}
        >
          Speed {rate}×
        </button>
      </div>
    </div>
  );
});

export default VoiceClipPlayer;
