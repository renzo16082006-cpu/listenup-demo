import { useEffect, useState } from 'react';
import type { MockPart } from '../types/mockExam';
import { checkWriting, countWords } from '../utils/writing';
import { Icon } from './Icon';

/** Lo que mira el examinador de Cambridge, para autoevaluarse con el modelo delante. */
const CRITERIA = [
  'Content: did you answer every point?',
  'Communicative achievement: is the tone right for the reader (friendly for a friend, formal for an organiser)?',
  'Organisation: paragraphs and linking words (because, however, on the other hand...)?',
  'Language: different tenses and vocabulary, and only small mistakes?',
];

/** Borrador guardado en este navegador, por si se recarga la página a mitad del texto. */
function readDraft(id: string): string {
  try {
    return localStorage.getItem(`listenup:writing:${id}`) ?? '';
  } catch {
    return '';
  }
}

type Props = { part: MockPart; isLast: boolean; onNext: () => void };

/**
 * Una parte de Writing: si hay varias tareas (artículo o historia), se elige una. Se escribe, se
 * comprueba lo que se puede comprobar sin IA y luego se compara con el modelo.
 */
export default function WritingPart({ part, isLast, onNext }: Props) {
  const [chosenId, setChosenId] = useState(part.items.length === 1 ? part.items[0].id : null);
  const item = part.items.find((each) => each.id === chosenId);
  const [text, setText] = useState(() => (chosenId ? readDraft(chosenId) : ''));
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!chosenId) return;
    try {
      localStorage.setItem(`listenup:writing:${chosenId}`, text);
    } catch {
      // Sin almacenamiento no se guarda el borrador; se puede escribir igual.
    }
  }, [chosenId, text]);

  const task = item?.writing;
  const checks = task && checked ? checkWriting(text, task) : [];

  return (
    <section className="flex animate-slide-in flex-col gap-4" aria-labelledby="part-title">
      <div className="text-center">
        <h2 id="part-title" className="text-xl">
          {part.title}
        </h2>
        <p className="text-slate-600">{part.instructions}</p>
      </div>

      {part.passage && (
        <article className="rounded-xl bg-surface p-4 leading-relaxed whitespace-pre-line ring-1 ring-slate-200">
          {part.passage}
        </article>
      )}

      {part.items.length > 1 && (
        <div
          role="radiogroup"
          aria-label="Choose one question"
          className="grid gap-3 sm:grid-cols-2"
        >
          {part.items.map((each) => (
            <button
              key={each.id}
              type="button"
              role="radio"
              aria-checked={each.id === chosenId}
              disabled={checked}
              onClick={() => {
                setChosenId(each.id);
                setText(readDraft(each.id));
              }}
              className={`rounded-xl p-4 text-left text-sm whitespace-pre-line ring-1 transition-[box-shadow] duration-150 ${
                each.id === chosenId
                  ? 'bg-blue-50 ring-2 ring-blue-500'
                  : 'bg-surface ring-slate-200 hover:ring-blue-400'
              }`}
            >
              {each.prompt}
            </button>
          ))}
        </div>
      )}

      {item && task && (
        <>
          {part.items.length === 1 && <p className="font-medium">{item.prompt}</p>}
          <textarea
            aria-label="Your answer"
            className="field-input min-h-72 font-sans leading-relaxed"
            spellCheck={false}
            readOnly={checked}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <p className="text-sm text-slate-600 tabular-nums">
            {countWords(text)} words · about {Math.round((task.minWords + task.maxWords) / 20) * 10}{' '}
            expected
          </p>

          {!checked ? (
            <button
              type="button"
              className="button button-primary self-start"
              disabled={countWords(text) < 10}
              onClick={() => setChecked(true)}
            >
              Check my writing
            </button>
          ) : (
            <>
              <ul className="flex flex-col gap-2" aria-label="Checks">
                {checks.map((check) => (
                  <li
                    key={check.label}
                    className={`rounded-lg p-3 text-sm ring-1 ${
                      check.ok ? 'bg-emerald-50 ring-emerald-300' : 'bg-red-50 ring-red-300'
                    }`}
                  >
                    <p className="font-semibold">
                      <Icon name={check.ok ? 'check' : 'x'} className="mr-1 size-4" />
                      {check.label}
                      <span className="sr-only">{check.ok ? ' (done)' : ' (missing)'}</span>
                    </p>
                    {!check.ok && <p className="text-slate-600">{check.detail}</p>}
                  </li>
                ))}
              </ul>

              <details className="rounded-xl bg-surface p-4 ring-1 ring-slate-200" open>
                <summary className="cursor-pointer font-semibold">Model answer</summary>
                <p className="mt-2 leading-relaxed whitespace-pre-line">{task.model}</p>
              </details>

              <section className="rounded-xl bg-amber-50/60 p-4 ring-1 ring-amber-200">
                <h3 className="font-semibold">Mark yourself like the examiner</h3>
                <ul className="mt-2 list-disc pl-5 text-sm">
                  {CRITERIA.map((criterion) => (
                    <li key={criterion}>{criterion}</li>
                  ))}
                </ul>
              </section>

              <div className="flex flex-wrap gap-2">
                <button type="button" className="button button-primary" onClick={onNext}>
                  {isLast ? 'Finish' : 'Next part'}
                  <Icon name="arrowRight" />
                </button>
                <button type="button" className="button" onClick={() => setChecked(false)}>
                  Keep editing
                </button>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
