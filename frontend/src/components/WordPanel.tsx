import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { translateSentence } from '../api/dictionary';
import { addWord } from '../api/vocabulary';
import ErrorMessage from './ErrorMessage';
import WordMeaning, { spanishQuery } from './WordMeaning';
import { Icon } from './Icon';

type Props = {
  /** Frase correcta (de una parte o de la escena): sus palabras se pueden consultar y guardar. */
  sentence: string;
  clipId: number;
  /** Guardar en "My words" exige haber iniciado sesión; consultar el significado, no. */
  canSave: boolean;
  /**
   * Palabra elegida fuera del panel (pulsando su casilla en el dictado). Si se pasa, aunque sea
   * `null`, no se muestra la lista de palabras y la elegida abre ya su significado.
   */
  picked?: string | null;
};

/** Palabras sueltas de la frase, sin puntuación ni repetidas. */
export function wordsOf(sentence: string): string[] {
  const words = sentence.match(/[\p{L}'’-]+/gu) ?? [];
  return [...new Set(words.map((word) => word.replace(/^['’-]+|['’-]+$/g, '')))].filter(Boolean);
}

/**
 * Las palabras de una frase ya corregida. Al elegir una se puede buscar su significado (con
 * ejemplos de cada uso) y, con sesión, guardarla en "My words". La traducción se pone sola (la del
 * primer significado en Wiktionary); solo si no la hay se pide escribirla.
 */
export default function WordPanel({ sentence, clipId, canSave, picked }: Props) {
  const fromBoxes = picked !== undefined;
  // Con `picked` el padre monta un panel nuevo (otra `key`) por cada palabra pulsada.
  const [word, setWord] = useState<string | null>(picked ?? null);
  const [showMeaning, setShowMeaning] = useState(Boolean(picked));
  const [translation, setTranslation] = useState('');
  // Wiktionary no tiene la traducción: se le pide al usuario.
  const [needsTranslation, setNeedsTranslation] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const queryClient = useQueryClient();

  /** La traducción escrita o, si no hay, la de Wiktionary; `null` si tampoco la hay. */
  async function translationFor(chosen: string): Promise<string | null> {
    if (translation.trim()) {
      return translation.trim();
    }
    try {
      const { senses } = await queryClient.fetchQuery(spanishQuery(chosen));
      return senses[0].spanish.slice(0, 3).join(', ');
    } catch {
      return null;
    }
  }

  const save = useMutation({
    mutationFn: async (chosen: string) => {
      const found = await translationFor(chosen);
      if (found === null) {
        setNeedsTranslation(true);
        return false;
      }
      await addWord({ word: chosen, translation: found, exampleSentence: sentence, clipId });
      return true;
    },
    onSuccess: (wasSaved, chosen) => {
      if (wasSaved) {
        setSaved((current) => [...current, chosen]);
        setTranslation('');
        setNeedsTranslation(false);
      }
    },
  });

  function choose(next: string) {
    save.reset();
    setWord(next === word ? null : next);
    setShowMeaning(false);
    setTranslation('');
    setNeedsTranslation(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    save.mutate(word!);
  }

  return (
    <section className="flex flex-col gap-3 rounded-md border border-slate-200 bg-surface p-4">
      <h2 className="font-sans text-sm font-semibold text-slate-700">
        {fromBoxes ? 'Click a word in the boxes' : 'Click a word'} to see what it means
        {canSave && ' or save it'}
      </h2>
      <SentenceTranslation key={sentence} sentence={sentence} />
      {word && fromBoxes && <p className="font-display text-2xl font-semibold">{word}</p>}
      <ul
        className={`flex flex-wrap gap-2 ${fromBoxes ? 'hidden' : ''}`}
        aria-label="Words of the sentence"
      >
        {wordsOf(sentence).map((candidate) => (
          <li key={candidate}>
            <button
              type="button"
              aria-pressed={candidate === word}
              className={`button px-3 py-1 ${candidate === word ? 'border-blue-700 text-blue-800' : ''}`}
              onClick={() => choose(candidate)}
            >
              {saved.includes(candidate) && <Icon name="check" className="mr-1 size-4" />}
              {candidate}
            </button>
          </li>
        ))}
      </ul>

      {word && (
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-3">
          {!showMeaning && (
            <button
              type="button"
              className="button self-start"
              onClick={() => setShowMeaning(true)}
            >
              Look up meaning of “{word}”
            </button>
          )}
          {showMeaning && <WordMeaning word={word} />}

          {canSave && !saved.includes(word) && (
            <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2">
              {needsTranslation && (
                <div className="grow">
                  <label htmlFor="save-word-translation" className="field-label">
                    We couldn’t find “{word}” in Spanish. Write the translation:
                  </label>
                  <input
                    id="save-word-translation"
                    className="field-input"
                    maxLength={100}
                    required
                    autoFocus
                    value={translation}
                    onChange={(event) => setTranslation(event.target.value)}
                  />
                </div>
              )}
              <button type="submit" className="button button-primary" disabled={save.isPending}>
                {save.isPending ? 'Saving…' : `Save “${word}” to My words`}
              </button>
            </form>
          )}
        </div>
      )}

      {saved.length > 0 && (
        <p role="status" className="text-sm text-emerald-800">
          <Icon name="check" className="mr-1 size-4" /> Saved to My words: {saved.join(', ')}
        </p>
      )}
      <ErrorMessage error={save.error} />
    </section>
  );
}

/** "Translate the sentence": la frase entera en español (traducción automática), cuando se pide. */
function SentenceTranslation({ sentence }: { sentence: string }) {
  const translation = useMutation({ mutationFn: () => translateSentence(sentence) });
  if (translation.data) {
    return (
      <p className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm" lang="es">
        <strong className="text-emerald-800">{translation.data.spanish}</strong>
        <span className="text-slate-600" lang="en">
          {' '}
          · automatic translation
        </span>
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="button self-start py-1 text-sm"
        disabled={translation.isPending}
        onClick={() => translation.mutate()}
      >
        {translation.isPending ? 'Translating…' : 'Translate the sentence'}
      </button>
      {translation.isError && (
        <span className="text-sm text-slate-600">No translation for this sentence right now.</span>
      )}
    </div>
  );
}
