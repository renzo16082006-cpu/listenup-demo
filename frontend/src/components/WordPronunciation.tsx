import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchPronunciation } from '../api/dictionary';

function pronunciationQuery(word: string) {
  return {
    queryKey: ['pronunciation', word.toLowerCase()],
    queryFn: () => fetchPronunciation(word),
    staleTime: Infinity,
    retry: false,
  };
}

/** Reproduce una grabación. Devuelve `false` si el navegador no ha podido (archivo caído...). */
function play(url: string): Promise<boolean> {
  return new Audio(url).play().then(
    () => true,
    () => false,
  );
}

/**
 * Dice una palabra con su primera grabación (US si la hay). La pronunciación se pide al llamarla y
 * queda en caché. Devuelve `false` si no hay grabación o no se ha podido reproducir.
 */
export async function playWord(queryClient: QueryClient, word: string): Promise<boolean> {
  const { sounds } = await queryClient.fetchQuery(pronunciationQuery(word));
  const recording = sounds.find((sound) => sound.audioUrl);
  return recording ? play(recording.audioUrl!) : false;
}

/**
 * Transcripción fonética de una palabra y un botón por acento para oír a una persona decirla. Si
 * no hay pronunciación, no se muestra nada: es un extra del diccionario.
 */
export default function WordPronunciation({ word }: { word: string }) {
  const pronunciation = useQuery(pronunciationQuery(word));
  const sounds = pronunciation.data?.sounds ?? [];
  if (sounds.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={`Pronunciation of ${word}`}>
      {sounds[0].ipa && <span className="text-slate-600">{sounds[0].ipa}</span>}
      {sounds
        .filter((sound) => sound.audioUrl)
        .map((sound) => (
          <button
            key={sound.audioUrl}
            type="button"
            className="button px-2 py-0.5 text-sm"
            aria-label={`Listen to ${word}${sound.accent ? ` (${sound.accent})` : ''}`}
            onClick={() => play(sound.audioUrl!)}
          >
            Listen{sound.accent && ` ${sound.accent}`}
          </button>
        ))}
    </div>
  );
}

/**
 * Botón que dice una palabra. La pronunciación se pide al pulsarlo, no antes: una página con
 * muchas palabras no hace muchas peticiones si no se usan.
 *
 * @param label texto del botón; por defecto, la propia palabra
 */
export function ListenButton({ word, label = word }: { word: string; label?: string }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<'idle' | 'loading' | 'missing'>('idle');

  async function listen() {
    setState('loading');
    try {
      setState((await playWord(queryClient, word)) ? 'idle' : 'missing');
    } catch {
      setState('missing');
    }
  }

  return (
    <button
      type="button"
      className="button px-3 py-1"
      aria-label={`Listen to ${word}`}
      title={state === 'missing' ? 'No recording for this word' : undefined}
      disabled={state === 'loading'}
      onClick={listen}
    >
      {label}
      {state === 'missing' && <span className="text-xs text-slate-500"> (no audio)</span>}
    </button>
  );
}
