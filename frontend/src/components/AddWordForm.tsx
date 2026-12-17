import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { addWord } from '../api/vocabulary';
import ErrorMessage from './ErrorMessage';
import { Icon } from './Icon';

/** Lo mismo que acepta el servidor: una palabra o una expresión de hasta 4 ("run out of"). */
const VALID_WORD = /^[\p{L}'’-]+( [\p{L}'’-]+){0,3}$/u;

/**
 * Añadir a "My words" una palabra que no salió en una escena: la palabra, su traducción y, si se
 * quiere, un ejemplo. Entra en las tarjetas desde hoy.
 */
export default function AddWordForm() {
  const queryClient = useQueryClient();
  const [word, setWord] = useState('');
  const [translation, setTranslation] = useState('');
  const [example, setExample] = useState('');
  const [invalid, setInvalid] = useState(false);
  const add = useMutation({
    mutationFn: () =>
      addWord({
        word: word.trim(),
        translation: translation.trim(),
        exampleSentence: example.trim() || undefined,
      }),
    onSuccess: () => {
      setWord('');
      setTranslation('');
      setExample('');
      queryClient.invalidateQueries({ queryKey: ['vocabulary'] });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const valid = VALID_WORD.test(word.trim().replace(/\s+/g, ' '));
    setInvalid(!valid);
    if (valid) {
      add.mutate();
    }
  }

  return (
    <section
      className="flex flex-col gap-3 rounded-2xl bg-surface p-5 ring-1 ring-slate-200"
      aria-labelledby="add-word"
    >
      <h2 id="add-word" className="font-semibold">
        Add your own word
      </h2>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end">
        <label className="flex flex-col gap-1 text-sm">
          English
          <input
            className="field-input"
            required
            maxLength={50}
            autoComplete="off"
            value={word}
            onChange={(event) => setWord(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Spanish
          <input
            lang="es"
            className="field-input"
            required
            maxLength={100}
            autoComplete="off"
            value={translation}
            onChange={(event) => setTranslation(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Example (optional)
          <input
            className="field-input"
            maxLength={300}
            autoComplete="off"
            value={example}
            onChange={(event) => setExample(event.target.value)}
          />
        </label>
        <button type="submit" className="button button-primary" disabled={add.isPending}>
          {add.isPending ? 'Adding…' : 'Add'}
        </button>
      </form>
      {invalid && (
        <p role="alert" className="text-sm text-red-700">
          Write one word or a short expression of up to 4 words, without numbers or commas.
        </p>
      )}
      {add.isSuccess && !add.isPending && (
        <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-700">
          <Icon name="check" /> Added. It&apos;s in your cards from today.
        </p>
      )}
      <ErrorMessage error={add.error} />
    </section>
  );
}
