import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteWord, fetchDueWords, fetchVocabulary } from '../api/vocabulary';
import AddWordForm from '../components/AddWordForm';
import DailyWords from '../components/DailyWords';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import Layout from '../components/Layout';
import type { VocabularyEntry } from '../types/user';
import { groupByLetter, splitAroundWord } from '../utils/vocabulary';
import { Icon } from '../components/Icon';

/**
 * Página `/vocabulary` ("My words"): las palabras guardadas, como un diccionario propio ordenado
 * por letras. Con "Hide translations" se ocultan las traducciones para ponerse a prueba.
 */
export default function Vocabulary() {
  const queryClient = useQueryClient();
  const words = useQuery({ queryKey: ['vocabulary'], queryFn: fetchVocabulary });
  const due = useQuery({ queryKey: ['vocabulary', 'due'], queryFn: fetchDueWords });
  const dueCount = due.data?.length ?? 0;
  const remove = useMutation({
    mutationFn: deleteWord,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vocabulary'] }),
  });
  const [search, setSearch] = useState('');
  const [quiz, setQuiz] = useState(false);
  const found = (words.data ?? []).filter((entry) =>
    `${entry.word} ${entry.translation}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <Layout wide>
      <header className="flex flex-col items-center gap-4 border-b border-slate-200 pb-6 text-center">
        <div className="max-w-xl">
          <h1>My words</h1>
          <p className="text-slate-600">
            {words.data?.length
              ? `${words.data.length} ${words.data.length === 1 ? 'word' : 'words'} saved.`
              : 'After a dictation, choose a word of the sentence to save it here.'}
          </p>
        </div>
        {words.data && words.data.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              aria-label="Search your words"
              placeholder="Search…"
              className="field-input w-44 py-1.5"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <button
              type="button"
              className="button"
              aria-pressed={quiz}
              onClick={() => setQuiz((on) => !on)}
            >
              {quiz ? 'Show translations' : 'Hide translations'}
            </button>
            <Link to="/cards" className="button button-primary">
              {dueCount > 0 ? `Practice ${dueCount} ${dueCount === 1 ? 'card' : 'cards'}` : 'Cards'}
            </Link>
          </div>
        )}
      </header>

      <DailyWords />
      <AddWordForm />

      <ErrorMessage error={remove.error} />
      {words.isPending && <p role="status">Loading your words…</p>}
      {words.isError && <ErrorMessage error={words.error} />}
      {words.data?.length === 0 && (
        <EmptyState
          icon="words"
          title="Your dictionary is empty"
          action={
            <Link to="/clips" className="button button-primary">
              Practice a scene
            </Link>
          }
        >
          Finish a scene and click any word of the sentence to save it with its translation.
        </EmptyState>
      )}
      {words.data && words.data.length > 0 && found.length === 0 && (
        <p className="text-slate-600">No words match “{search}”.</p>
      )}
      {quiz && found.length > 0 && (
        <p className="text-sm text-slate-600">Click a word to see its translation.</p>
      )}

      {groupByLetter(found).map(([letter, entries]) => (
        <section
          key={letter}
          className="grid gap-x-6 gap-y-2 sm:grid-cols-[3rem_1fr]"
          aria-label={`Words with ${letter}`}
        >
          <p aria-hidden="true" className="font-display text-4xl leading-none text-slate-300">
            {letter}
          </p>
          <ul className="grid gap-x-8 md:grid-cols-2">
            {entries.map((entry) => (
              <WordEntry
                key={entry.id}
                entry={entry}
                quiz={quiz}
                deleting={remove.isPending}
                onDelete={() => remove.mutate(entry.id)}
              />
            ))}
          </ul>
        </section>
      ))}
    </Layout>
  );
}

type EntryProps = {
  entry: VocabularyEntry;
  quiz: boolean;
  deleting: boolean;
  onDelete: () => void;
};

function WordEntry({ entry, quiz, deleting, onDelete }: EntryProps) {
  const [revealed, setRevealed] = useState(false);
  const hidden = quiz && !revealed;

  return (
    <li className="group flex flex-col gap-1 border-t border-slate-200 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-xl font-semibold">{entry.word}</span>
          {hidden ? (
            <button
              type="button"
              className="text-sm text-blue-800 underline"
              onClick={() => setRevealed(true)}
            >
              Show translation
            </button>
          ) : (
            <span lang="es" className="text-slate-600">
              {entry.translation}
            </span>
          )}
        </p>
        <button
          type="button"
          className="shrink-0 text-xs text-slate-500 underline opacity-100 transition-opacity duration-150 hover:text-red-700 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
          aria-label={`Delete ${entry.word}`}
          disabled={deleting}
          onClick={onDelete}
        >
          Delete
        </button>
      </div>
      {entry.exampleSentence && (
        <p className="text-sm text-slate-700 italic">
          “
          {splitAroundWord(entry.exampleSentence, entry.word).map((part, index) =>
            // Las partes impares son la palabra guardada.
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
      )}
      {entry.clipId !== null && (
        <Link to={`/practice/${entry.clipId}`} className="self-start text-sm text-blue-800">
          Listen again <Icon name="arrowRight" />
        </Link>
      )}
    </li>
  );
}
