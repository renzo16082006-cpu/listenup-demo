import { useQuery } from '@tanstack/react-query';
import { fetchSpanish, lookUpWord } from '../api/dictionary';
import ErrorMessage from './ErrorMessage';
import WordPronunciation from './WordPronunciation';

/** La misma consulta (y la misma caché) para el panel de significados y para guardar la palabra. */
export function spanishQuery(word: string) {
  return {
    queryKey: ['spanish', word],
    queryFn: () => fetchSpanish(word),
    staleTime: Infinity,
    retry: false,
  };
}

/** Diccionario inglés-español hecho por personas: la traducción no sale de ninguna IA. */
function spanishDictionaryUrl(word: string): string {
  return `https://www.wordreference.com/es/translation.asp?tranword=${encodeURIComponent(word)}`;
}

/**
 * Cómo se dice en español, por significados. Si Wiktionary no lo tiene, no se enseña nada (queda el
 * enlace a WordReference).
 */
function SpanishMeanings({ word }: { word: string }) {
  const spanish = useQuery(spanishQuery(word));
  if (!spanish.data) {
    return null;
  }
  return (
    <section
      className="rounded-md border border-emerald-200 bg-emerald-50 p-3"
      aria-label={`${word} in Spanish`}
    >
      <h3 className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
        In Spanish
        {spanish.data.word.toLowerCase() !== word.toLowerCase() && ` (from “${spanish.data.word}”)`}
        {spanish.data.automatic && (
          <span className="font-normal tracking-normal normal-case"> · automatic translation</span>
        )}
      </h3>
      <ul className="mt-1 flex flex-col gap-1 text-sm">
        {spanish.data.senses.map((sense) => (
          <li key={sense.meaning + sense.spanish.join()}>
            <strong lang="es" className="text-emerald-800">
              {sense.spanish.join(', ')}
            </strong>
            {sense.meaning && <span className="text-slate-600"> · {sense.meaning}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Significados de una palabra con un ejemplo de cada uso, agrupados por tipo de palabra, para ver
 * en qué casos significa una cosa u otra. Los datos son de Wiktionary (CC BY-SA): hay que citarlo.
 */
export default function WordMeaning({ word }: { word: string }) {
  const entry = useQuery({
    queryKey: ['dictionary', word],
    queryFn: () => lookUpWord(word),
    staleTime: Infinity,
    retry: false,
  });

  if (entry.isPending) {
    return <p className="text-sm text-slate-600">Looking up “{word}”…</p>;
  }
  if (entry.isError) {
    return <ErrorMessage error={entry.error} />;
  }

  const { meanings, sourceUrl } = entry.data;
  return (
    <section className="flex flex-col gap-3" aria-label={`Meaning of ${word}`}>
      <p className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-lg font-semibold">{entry.data.word}</span>
        <a
          href={spanishDictionaryUrl(entry.data.word)}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-blue-800 underline"
        >
          See it in Spanish (WordReference)
        </a>
      </p>
      <WordPronunciation word={entry.data.word} />
      <SpanishMeanings word={entry.data.word} />
      {meanings.map((meaning) => (
        <div key={meaning.partOfSpeech}>
          <h3 className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
            {meaning.partOfSpeech}
          </h3>
          <ol className="mt-1 flex list-decimal flex-col gap-1.5 pl-5 text-sm">
            {meaning.definitions.map((definition, index) => (
              <li key={index}>
                {definition.definition}
                {definition.example && (
                  <span className="block text-slate-600 italic">“{definition.example}”</span>
                )}
              </li>
            ))}
          </ol>
        </div>
      ))}
      <p className="text-xs text-slate-500">
        Source:{' '}
        <a href={sourceUrl} target="_blank" rel="noreferrer" className="underline">
          Wiktionary
        </a>{' '}
        (CC BY-SA)
      </p>
    </section>
  );
}
