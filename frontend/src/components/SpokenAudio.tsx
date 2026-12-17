import { useEffect, useState } from 'react';
import type { AudioLine } from '../types/mockExam';
import { Icon } from './Icon';

/** Como en el examen: cada grabación se escucha dos veces. */
const MAX_PLAYS = 2;

const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Voces en inglés del navegador; la lista llega tarde en algunos navegadores (evento voiceschanged). */
function useEnglishVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (!canSpeak()) return;
    const synth = window.speechSynthesis;
    const load = () => setVoices(synth.getVoices().filter((voice) => voice.lang.startsWith('en')));
    load();
    synth.addEventListener('voiceschanged', load);
    return () => synth.removeEventListener('voiceschanged', load);
  }, []);
  return voices;
}

type Props = {
  lines: AudioLine[];
  /** Tras corregir: se puede leer lo que se dijo. */
  showTranscript: boolean;
};

/**
 * Un audio del Listening leído por la voz del navegador: una voz distinta para cada persona (A, B)
 * y el narrador (N). Se puede escuchar dos veces, como en el examen; tras corregir, la transcripción.
 */
export default function SpokenAudio({ lines, showTranscript }: Props) {
  const voices = useEnglishVoices();
  const [plays, setPlays] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  // Si se sale de la parte a mitad de un audio, que no siga hablando.
  useEffect(
    () => () => {
      if (canSpeak()) window.speechSynthesis.cancel();
    },
    [],
  );

  function play() {
    const synth = window.speechSynthesis;
    synth.cancel();
    setSpeaking(true);
    setPlays((count) => count + 1);
    // Cada persona (A, B o los hablantes 1-5 del B2) con su voz; el narrador, con la primera.
    const numbered = (speaker: string) => /^\d+$/.test(speaker);
    const cast = [...new Set(lines.map((line) => line.speaker))]
      .filter((speaker) => speaker !== 'N' && !numbered(speaker))
      .sort();
    lines.forEach((line, index) => {
      const utterance = new SpeechSynthesisUtterance(line.text);
      utterance.lang = 'en-GB';
      utterance.rate = 0.92;
      // Los hablantes numerados (Part 3 del B2) salen cada uno en su audio: el número da la voz.
      const position = numbered(line.speaker)
        ? Number(line.speaker) - 1
        : Math.max(0, cast.indexOf(line.speaker));
      const voice = voices[position % Math.max(1, voices.length)];
      if (voice) utterance.voice = voice;
      // Más personas que voces: se cambia el tono para que no suenen igual.
      const round = Math.floor(position / Math.max(1, voices.length));
      if (round > 0) utterance.pitch = [1, 1.3, 0.8, 1.15, 0.9][round % 5];
      if (index === lines.length - 1) utterance.onend = () => setSpeaking(false);
      synth.speak(utterance);
    });
  }

  if (!canSpeak()) {
    return (
      <p role="alert" className="text-sm text-red-800">
        This browser can't read the audio aloud. Try Chrome, Edge or Safari.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="button"
          disabled={speaking || (plays >= MAX_PLAYS && !showTranscript)}
          onClick={play}
        >
          <Icon name={speaking ? 'volume' : 'play'} />
          {speaking ? 'Playing…' : plays === 0 ? 'Play' : 'Play again'}
        </button>
        {!showTranscript && (
          <span className="text-sm text-slate-600">
            {MAX_PLAYS - plays} {MAX_PLAYS - plays === 1 ? 'play' : 'plays'} left
          </span>
        )}
      </div>
      {showTranscript && (
        <details className="text-sm">
          <summary className="cursor-pointer text-slate-600">Transcript</summary>
          <ul className="mt-1 flex flex-col gap-1">
            {lines.map((line, index) => (
              <li key={index}>
                {line.speaker !== 'N' && <strong className="mr-1">{line.speaker}:</strong>}
                {line.text}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
