import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { checkAnswer, checkLine, revealLine, revealWord } from '../api/clips';
import { useAuth } from '../hooks/useAuth';
import { wordsForBoxes } from '../utils/transcript';
import type { CheckResult, Clip } from '../types/clip';
import ClozeLine, { splitMask } from './ClozeLine';
import DiffView from './DiffView';
import ErrorMessage from './ErrorMessage';
import GrammarToReview from './GrammarToReview';
import HintBar, { FREE_HINTS } from './HintBar';
import SceneSummary from './SceneSummary';
import WordPanel from './WordPanel';
import ClipPlayer from './ClipPlayer';
import type { ClipPlayerHandle } from './YouTubeClipPlayer';
import { Icon } from './Icon';
import XpGain from './XpGain';

type Props = {
  clip: Clip;
  /** Ruta del siguiente clip de la lista, o `null` si este es el último. */
  nextPath: string | null;
};

/** Precisión con la que el servidor da una escena por superada. */
const PASS_ACCURACY = 0.9;

/** Copia de una lista con un elemento cambiado (las listas de estado no se modifican). */
function withItem<T>(list: T[], index: number, value: T): T[] {
  const next = [...list];
  next[index] = value;
  return next;
}

/**
 * Un dictado, parte a parte: suena una frase de la escena y el vídeo se pausa; el usuario la
 * escribe en sus huecos y la comprueba. Puede ir a la parte anterior o a la siguiente cuando quiera,
 * y ver la respuesta solo de la parte en la que está. "Finish scene" corrige la escena entera y
 * guarda el intento.
 *
 * Atajos de teclado: Enter comprueba (o pasa a la siguiente parte si ya está bien), Ctrl+Espacio
 * repite la parte y Ctrl+→ pasa al siguiente clip.
 */
export default function DictationExercise({ clip, nextPath }: Props) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const player = useRef<ClipPlayerHandle>(null);
  const freeHints = Math.min(FREE_HINTS, clip.hints.length);
  // Palabras que el usuario ha pedido como ayuda ("parte:palabra"); cada una cuenta como pista.
  const [revealedWords, setRevealedWords] = useState<Set<string>>(() => new Set());
  // Casilla elegida para "Help with this word" (la última en la que se ha hecho clic).
  const [selectedWord, setSelectedWord] = useState<number | null>(null);
  const [replays, setReplays] = useState(0);
  const [currentLine, setCurrentLine] = useState(0);
  const [outcomes, setOutcomes] = useState<(CheckResult | undefined)[]>([]);
  const [answers, setAnswers] = useState<(string | undefined)[]>([]);
  // Lo que había escrito en cada parte justo antes de pulsar "Show answer": eso sí lo sabía.
  const [typedBeforeAnswer, setTypedBeforeAnswer] = useState<(string[] | undefined)[]>([]);
  // Las pistas desbloqueadas aparecen ya escritas en su hueco.
  const [words, setWords] = useState(() =>
    clip.lines.map((line) =>
      line.blanks.map(
        (blank) =>
          blank.given ??
          (blank.hint !== undefined && blank.hint < freeHints ? clip.hints[blank.hint] : ''),
      ),
    ),
  );
  const playOnLineChange = useRef(false);
  // Palabra de una parte ya resuelta que se ha pulsado para ver su significado.
  const [pickedWord, setPickedWord] = useState<string | null>(null);

  const line = clip.lines[currentLine];
  const lineAnswer = words[currentLine].filter(Boolean).join(' ');
  const isFirstLine = currentLine === 0;
  const isLastLine = currentLine === clip.lines.length - 1;

  const lineCheck = useMutation({
    mutationFn: (index: number) => checkLine(clip.id, index, words[index]),
    onSuccess: (result, index) => setOutcomes((current) => withItem(current, index, result)),
  });
  const wordReveal = useMutation({
    mutationFn: ({ lineIndex, wordIndex }: { lineIndex: number; wordIndex: number }) =>
      revealWord(clip.id, lineIndex, wordIndex),
    onSuccess: ({ word }, { lineIndex, wordIndex }) => {
      writeWords(lineIndex, wordIndex, [word]);
      setRevealedWords((current) => new Set(current).add(`${lineIndex}:${wordIndex}`));
      setSelectedWord(null);
    },
  });
  const lineReveal = useMutation({
    mutationFn: (index: number) => revealLine(clip.id, index),
    onMutate: (index) => setTypedBeforeAnswer((current) => withItem(current, index, words[index])),
    onSuccess: ({ transcript }, index) => {
      setAnswers((current) => withItem(current, index, transcript));
      writeWords(index, 0, wordsForBoxes(transcript));
    },
  });
  // Lo que el usuario sabía de verdad: en las partes con "Show answer" va lo que había escrito
  // antes de verla, aunque en pantalla muestren la respuesta. Si no, revelar haría aprobar.
  const ownWords = words.flatMap((lineWords, lineIndex) =>
    answers[lineIndex] === undefined
      ? lineWords
      : (typedBeforeAnswer[lineIndex] ??
        clip.lines[lineIndex].blanks.map((blank) => blank.given ?? '')),
  );
  const check = useMutation({
    mutationFn: () =>
      checkAnswer(clip.id, {
        answer: ownWords.filter(Boolean).join(' '),
        words: ownWords,
        // Las partes vistas con "Show answer" no van aquí: las cuenta el servidor.
        hintsUsed: revealedWords.size,
        replays,
      }),
  });

  const result = check.data;
  const finished = result !== undefined;
  const outcome = outcomes[currentLine];
  const answer = answers[currentLine];
  // La frase de la parte solo se conoce cuando está superada o revelada (regla anti-trampas).
  const knownLineSentence = outcome?.transcript ?? answer;
  const canMoveOn = outcome?.passed === true || answer !== undefined;
  const error = check.error ?? lineCheck.error ?? lineReveal.error;
  const needsSignIn = error instanceof ApiError && error.status === 401;

  useEffect(() => {
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if (!event.ctrlKey) {
        return;
      }
      if (event.code === 'Space') {
        event.preventDefault();
        player.current?.play();
      } else if (event.key === 'ArrowRight' && nextPath) {
        event.preventDefault();
        navigate(nextPath);
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [navigate, nextPath]);

  // Al cambiar de parte suena la nueva. El reproductor ya tiene el trozo nuevo: sus efectos se
  // ejecutan antes que los de este componente.
  useEffect(() => {
    if (playOnLineChange.current) {
      playOnLineChange.current = false;
      player.current?.play();
    }
  }, [currentLine]);

  function goToLine(index: number) {
    playOnLineChange.current = true;
    setSelectedWord(null);
    setPickedWord(null);
    setCurrentLine(index);
  }

  /** Siguiente parte o, en la última, corregir la escena entera. */
  function goForward() {
    if (!isLastLine) {
      goToLine(currentLine + 1);
    } else if (!check.isPending) {
      check.mutate();
    }
  }

  /** Enter: si ya se puede seguir, siguiente parte; si no, comprobar esta. */
  function handleEnter() {
    if (canMoveOn) {
      goForward();
    } else if (!lineCheck.isPending && lineAnswer !== '') {
      lineCheck.mutate(currentLine);
    }
  }

  /** Escribe `values` en los huecos de una parte a partir de `wordIndex`. */
  function writeWords(lineIndex: number, wordIndex: number, values: string[]) {
    setWords((current) =>
      current.map((lineWords, i) =>
        i === lineIndex
          ? lineWords.map((word, j) =>
              j >= wordIndex && j < wordIndex + values.length ? values[j - wordIndex] : word,
            )
          : lineWords,
      ),
    );
  }

  /**
   * Parte en la que va cada pista (la de su hueco), o `undefined` si no coincide con ninguna
   * palabra: esas valen para toda la escena.
   */
  const hintPart = clip.hints.map((_hint, index) =>
    clip.lines.findIndex((clipLine) => clipLine.blanks.some((blank) => blank.hint === index)),
  );
  const isForThisPart = (index: number) =>
    hintPart[index] === -1 || hintPart[index] === currentLine;
  // Las primeras pistas son gratis y se ven desde el principio; para más ayuda se elige palabra.
  const partHints = clip.hints.flatMap((hint, index) =>
    index < freeHints && isForThisPart(index) ? [hint] : [],
  );
  // Casillas que ya muestran la palabra correcta (pista gratis o ayuda pedida): no se editan.
  const locked = line.blanks.map(
    (blank, wordIndex) =>
      answer !== undefined ||
      blank.given !== undefined ||
      revealedWords.has(`${currentLine}:${wordIndex}`) ||
      (blank.hint !== undefined &&
        blank.hint < freeHints &&
        words[currentLine][wordIndex] === clip.hints[blank.hint]),
  );

  const statuses = answer === undefined ? outcome?.boxes : undefined;
  const helpWord = pickHelpWord();

  /**
   * Casilla para "Help with word": la elegida si aún hace falta ayuda en ella; si no, la primera
   * que la necesite (en rojo o naranja tras comprobar; vacía antes). Nunca una que ya está bien.
   */
  function pickHelpWord(): number | undefined {
    const open = line.blanks.flatMap((blank, word) =>
      !locked[word] && splitMask(blank.mask).blank !== '' && statuses?.[word] !== 'CORRECT'
        ? [word]
        : [],
    );
    const needHelp = statuses ? open : open.filter((word) => words[currentLine][word] === '');
    if (selectedWord !== null && needHelp.includes(selectedWord)) {
      return selectedWord;
    }
    return (
      needHelp[0] ??
      (selectedWord !== null && open.includes(selectedWord) ? selectedWord : undefined)
    );
  }

  const forwardLabel = isLastLine ? 'Finish scene' : 'Next part';

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <Link
          to="/clips"
          className="-my-2 self-start py-2 text-sm text-slate-600 hover:text-slate-900"
        >
          <Icon name="arrowLeft" /> All scenes
        </Link>
        <h1 className="text-xl font-bold">{clip.title ?? clip.collectionName}</h1>
        <p className="text-sm text-slate-600">
          {clip.collectionName} · Level {clip.level} ·{' '}
          {clip.accent === 'OTHER' ? 'Other' : clip.accent} accent
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {/* En pantallas anchas el vídeo se queda fijo a la izquierda y lo de escribir va al lado:
            así no hay que bajar y subir entre el vídeo y las casillas. */}
        <div className="flex flex-col gap-3 lg:sticky lg:top-20">
          <ClipPlayer
            ref={player}
            clip={clip}
            line={line}
            onReplay={() => setReplays((count) => count + 1)}
          />
          <p className="text-sm text-slate-600">
            Source:{' '}
            {clip.sourceUrl ? (
              <a href={clip.sourceUrl} target="_blank" rel="noreferrer" className="underline">
                {clip.sourceName}
              </a>
            ) : (
              clip.sourceName
            )}
          </p>

          <p className="hidden text-xs text-slate-500 sm:block">
            Shortcuts: <kbd>Space</kbd> next word · <kbd>Enter</kbd> check / next part ·{' '}
            <kbd>Ctrl</kbd>+<kbd>Space</kbd> replay the part · <kbd>Ctrl</kbd>+<kbd>→</kbd> next
            scene
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          {!finished && (
            <section
              className="flex flex-col gap-4 rounded-xl bg-surface p-4 ring-1 ring-slate-200 sm:p-5"
              aria-label="Dictation"
            >
              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-slate-600">
                  Part {currentLine + 1} of {clip.lines.length}
                  {clip.lines.length > 1 && (
                    <span className="font-normal">
                      {clip.youtubeVideoId === null
                        ? ' · each part is read on its own'
                        : ' · the video stops after each part'}
                    </span>
                  )}
                </p>
                {clip.lines.length > 1 && (
                  <ol className="flex gap-1" aria-hidden="true">
                    {clip.lines.map((_line, index) => (
                      <li
                        key={index}
                        className={`h-1.5 flex-1 rounded-full ${
                          index === currentLine
                            ? 'bg-blue-600'
                            : outcomes[index]?.passed || answers[index] !== undefined
                              ? 'bg-emerald-500'
                              : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </ol>
                )}
              </div>

              <ClozeLine
                key={currentLine}
                line={line}
                lineNumber={currentLine + 1}
                words={words[currentLine]}
                locked={locked}
                // Los colores de la corrección se ven en cada casilla hasta que se cambie algo.
                statuses={statuses}
                onFocusWord={(word) => {
                  setSelectedWord(word);
                  if (knownLineSentence) {
                    setPickedWord(wordsForBoxes(knownLineSentence)[word] ?? null);
                  }
                }}
                onChange={(word, values) => {
                  if (outcome && !outcome.passed) {
                    setOutcomes((current) => withItem(current, currentLine, undefined));
                  }
                  writeWords(currentLine, word, values);
                }}
                onEnter={handleEnter}
                readOnly={canMoveOn}
              />

              <HintBar hints={partHints} />

              {!canMoveOn && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-slate-600">Stuck?</span>
                  <button
                    type="button"
                    className="button py-1 text-sm"
                    title="Shows the word of a box that is still empty or wrong (counts as a hint). Click a box first to choose it."
                    disabled={helpWord === undefined || wordReveal.isPending}
                    onClick={() =>
                      helpWord !== undefined &&
                      wordReveal.mutate({ lineIndex: currentLine, wordIndex: helpWord })
                    }
                  >
                    {helpWord === undefined ? 'Help with a word' : `Help with word ${helpWord + 1}`}
                  </button>
                  <button
                    type="button"
                    className="button py-1 text-sm"
                    disabled={lineReveal.isPending}
                    onClick={() => lineReveal.mutate(currentLine)}
                  >
                    Show answer
                  </button>
                </div>
              )}

              {/* Volver a la izquierda; seguir a la derecha, con el botón principal en la esquina. */}
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
                {clip.lines.length > 1 && (
                  <button
                    type="button"
                    className="button"
                    disabled={isFirstLine}
                    onClick={() => goToLine(currentLine - 1)}
                  >
                    <Icon name="arrowLeft" /> Previous
                  </button>
                )}
                <span className="flex-1" />
                {canMoveOn ? (
                  <button
                    type="button"
                    className="button button-primary"
                    disabled={check.isPending}
                    onClick={goForward}
                  >
                    {check.isPending ? 'Checking…' : forwardLabel}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="button"
                      disabled={check.isPending}
                      onClick={goForward}
                    >
                      {isLastLine ? forwardLabel : 'Skip'}
                      <Icon name="arrowRight" />
                    </button>
                    <button
                      type="button"
                      className="button button-primary min-w-24"
                      disabled={lineCheck.isPending || lineAnswer === ''}
                      onClick={() => lineCheck.mutate(currentLine)}
                    >
                      {lineCheck.isPending ? 'Checking…' : 'Check'}
                    </button>
                  </>
                )}
              </div>

              {/* Con la respuesta ya a la vista, "Fix the red boxes" no tiene sentido. */}
              {outcome && answer === undefined && (
                <div
                  aria-live="polite"
                  className={`flex flex-col gap-2 rounded-md border p-3 ${
                    outcome.passed
                      ? 'animate-bounce-once border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-surface'
                  }`}
                >
                  <p className="font-semibold">
                    {outcome.passed
                      ? 'Correct!'
                      : 'Not yet. Fix the boxes marked ✕, ≈ or ∅, or skip this part.'}{' '}
                    <span className="font-normal">
                      {Math.round(outcome.accuracy * 100)}% of the words right
                    </span>
                  </p>
                  {!outcome.passed && <BoxLegend />}
                </div>
              )}

              {answer !== undefined && (
                <p aria-live="polite" className="text-sm text-slate-600">
                  The answer is in the boxes.
                </p>
              )}

              {knownLineSentence && (
                <WordPanel
                  key={`${currentLine}:${pickedWord}`}
                  sentence={knownLineSentence}
                  clipId={clip.id}
                  canSave={user !== null}
                  picked={pickedWord}
                />
              )}
            </section>
          )}

          {needsSignIn ? (
            <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
              You need a session to practice this scene.{' '}
              <Link to={`/login?next=/practice/${clip.id}`} className="font-medium underline">
                Try it as a guest
              </Link>
              : one click, no account.
            </p>
          ) : (
            <ErrorMessage error={error} />
          )}

          {result && (
            <section
              aria-live="polite"
              className="relative flex flex-col gap-3 rounded-md border border-slate-200 bg-surface p-4"
            >
              {result.xp !== undefined && result.xp > 0 && <XpGain xp={result.xp} />}
              <h2 className="text-lg font-semibold">
                {result.passed ? 'Well done!' : 'Scene finished.'}{' '}
                <span className="font-normal text-slate-600">
                  Accuracy: {Math.round(result.accuracy * 100)}%
                </span>
                {result.xp !== undefined && result.xp > 0 && (
                  <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-sm text-amber-900">
                    +{result.xp} XP
                  </span>
                )}
              </h2>
              {/* Todo bien pero sin superar: el servidor no da por superada una escena hecha casi
                  toda con "Help with word". */}
              {!result.passed && result.accuracy >= PASS_ACCURACY && (
                <p className="text-sm text-slate-600">
                  Too many words came from Help. Try the scene again on your own to pass it.
                </p>
              )}
              {result.boxes && result.transcript ? (
                <SceneSummary
                  lines={clip.lines}
                  transcript={result.transcript}
                  boxes={result.boxes}
                  typed={ownWords}
                  revealed={clip.lines.map((_line, index) => answers[index] !== undefined)}
                />
              ) : (
                <DiffView tokens={result.tokens} />
              )}
              <GrammarToReview tokens={result.tokens} />
              {!user && (
                <p className="rounded-md border border-blue-100 bg-blue-50 p-3 text-sm">
                  Liked it?{' '}
                  <Link
                    to={`/login?next=/practice/${clip.id}`}
                    className="font-medium text-blue-800 underline"
                  >
                    Try it as a guest
                  </Link>{' '}
                  to practice every scene, grammar, sounds, cards and the exam.
                </p>
              )}
            </section>
          )}

          {result &&
            (nextPath ? (
              <Link to={nextPath} className="button button-primary self-start">
                Next scene <Icon name="arrowRight" />
              </Link>
            ) : (
              <Link to="/clips" className="button button-primary self-start">
                You finished this list. Back to scenes
              </Link>
            ))}

          {result?.transcript && (
            <WordPanel sentence={result.transcript} clipId={clip.id} canSave={user !== null} />
          )}
        </div>
      </div>
    </div>
  );
}

/** Qué significa cada color de las casillas tras corregir una parte. */
function BoxLegend() {
  const items = [
    ['bg-emerald-500', '', 'right'],
    ['bg-amber-500', '≈', 'almost (check the spelling)'],
    ['bg-red-500', '✕ ∅', 'wrong or missing'],
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
      {items.map(([color, symbol, text]) => (
        <li key={text} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`h-1 w-4 rounded-full ${color}`} />
          {symbol && <span aria-hidden="true">{symbol}</span>}
          {text}
        </li>
      ))}
    </ul>
  );
}
