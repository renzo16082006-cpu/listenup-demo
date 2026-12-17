import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addWord, fetchDailyWords, fetchVocabulary } from '../api/vocabulary';
import { useAuth } from '../hooks/useAuth';
import type { DailyWord } from '../types/user';
import { splitAroundWord } from '../utils/vocabulary';
import ErrorMessage from './ErrorMessage';
import { Icon } from './Icon';

/**
 * Las 5 palabras útiles del día, con su traducción y un ejemplo. Con sesión, cada una se puede
 * añadir a "My words" (y así entra en las tarjetas).
 */
export default function DailyWords() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const daily = useQuery({ queryKey: ['daily-words'], queryFn: fetchDailyWords });
  const saved = useQuery({
    queryKey: ['vocabulary'],
    queryFn: fetchVocabulary,
    enabled: user !== null,
  });
  // Una o varias a la vez ("Add all"): se guardan de una en una, son como mucho 5.
  const add = useMutation({
    mutationFn: async (words: DailyWord[]) => {
      for (const word of words) {
        await addWord({
          word: word.word,
          translation: word.meaningEs,
          exampleSentence: word.exampleEn,
        });
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['vocabulary'] }),
  });
  const savedWords = new Set(saved.data?.map((entry) => entry.word));
  const unsaved = daily.data?.filter((word) => !savedWords.has(word.word.toLowerCase())) ?? [];

  if (!daily.data) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="daily-words">
      <div className="flex flex-col items-center gap-2 text-center">
        <h2 id="daily-words" className="text-2xl">
          Today&apos;s 5 words
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <p className="text-sm text-slate-600">
            New words every day. Add the ones you don&apos;t know.
          </p>
          {user && saved.data && unsaved.length > 1 && (
            <button
              type="button"
              className="button px-3 py-1"
              disabled={add.isPending}
              onClick={() => add.mutate(unsaved)}
            >
              + Add all {unsaved.length}
            </button>
          )}
        </div>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
        {daily.data.map((word) => {
          const isSaved = savedWords.has(word.word.toLowerCase());
          return (
            <li
              key={word.word}
              className="flex flex-col gap-2 rounded-xl bg-surface p-4 ring-1 ring-slate-200"
            >
              <p className="font-display text-xl font-semibold">{word.word}</p>
              <p lang="es" className="text-sm text-slate-700">
                {word.meaningEs}
              </p>
              <p className="text-sm text-slate-600 italic">
                “
                {splitAroundWord(word.exampleEn, word.word).map((part, index) =>
                  index % 2 === 1 ? (
                    <mark key={index} className="marker not-italic">
                      {part}
                    </mark>
                  ) : (
                    part
                  ),
                )}
                ”
              </p>
              {user &&
                (isSaved ? (
                  <p className="mt-auto flex items-center gap-1 text-sm font-medium text-emerald-700">
                    <Icon name="check" /> In My words
                  </p>
                ) : (
                  <button
                    type="button"
                    className="button mt-auto self-start px-3 py-1"
                    disabled={add.isPending}
                    onClick={() => add.mutate([word])}
                    aria-label={`Add “${word.word}” to My words`}
                  >
                    + Add
                  </button>
                ))}
            </li>
          );
        })}
      </ul>
      <ErrorMessage error={add.error} />
    </section>
  );
}
