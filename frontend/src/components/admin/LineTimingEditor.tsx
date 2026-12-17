import { useEffect, useRef, useState } from 'react';
import type { AdminClip, ClipInput, TranscriptLineInput } from '../../types/clip';
import { LINE_TAIL_SECONDS } from '../../utils/lineTiming';
import ErrorMessage from '../ErrorMessage';
import YouTubeClipPlayer, { type ClipPlayerHandle } from '../YouTubeClipPlayer';
import { formatTime } from './ClipForm';

const STEPS = [-0.5, -0.1, 0.1, 0.5];
/** Lo mínimo que puede durar una línea al moverle el inicio o el fin. */
const MIN_LINE_SECONDS = 0.1;

type Props = {
  clip: AdminClip;
  /** El vídeo del clip: las escenas de voz no tienen tiempos que ajustar. */
  videoId: string;
  error: unknown;
  isSaving: boolean;
  onSubmit: (input: ClipInput) => void;
  onCancel: () => void;
};

/** Evita los restos de sumar decimales (0.1 + 0.2 = 0.30000000000000004). */
function round(seconds: number): number {
  return Math.round(seconds * 100) / 100;
}

/** Un clip de una sola frase se ajusta como una escena de una línea. */
function initialLines(clip: AdminClip): TranscriptLineInput[] {
  return clip.lines.length > 0
    ? clip.lines
    : [{ startSeconds: clip.startSeconds, endSeconds: null, text: clip.transcript }];
}

/**
 * Ajuste de oído de los tiempos de cada línea: se escucha solo esa línea con el reproductor real,
 * se mueve su inicio o su fin y vuelve a sonar. Una línea a la que no se le toca el fin sigue
 * acabando donde empieza la siguiente (más el margen del reproductor).
 */
export default function LineTimingEditor({
  clip,
  videoId,
  error,
  isSaving,
  onSubmit,
  onCancel,
}: Props) {
  const [lines, setLines] = useState(() => initialLines(clip));
  const [selected, setSelected] = useState(0);
  const [reviewed, setReviewed] = useState(clip.timingReviewed);
  // Cada cambio de este número vuelve a reproducir la línea elegida.
  const [playRequest, setPlayRequest] = useState(0);
  // Marcar al escuchar: suena la escena entera y se pulsa al acabar cada línea.
  const [marking, setMarking] = useState<{
    index: number;
    segment: { start: number; end: number };
  } | null>(null);
  const player = useRef<ClipPlayerHandle>(null);

  // El efecto del reproductor que cambia de trozo es de un componente hijo, así que ya ha
  // corrido cuando llega este: suena la línea con los tiempos nuevos.
  useEffect(() => {
    if (playRequest > 0) {
      player.current?.play();
    }
  }, [playRequest]);

  /** Fin que suena: el propio o, si no tiene, el inicio de la línea siguiente más el margen. */
  function endOf(index: number): number {
    const nextStart = lines[index + 1]?.startSeconds ?? clip.endSeconds;
    return lines[index].endSeconds ?? round(nextStart + LINE_TAIL_SECONDS);
  }

  function playLine(index: number) {
    setSelected(index);
    setPlayRequest((request) => request + 1);
  }

  function startMarking() {
    const start = lines[0].startSeconds;
    // Hasta 20 s (lo que puede durar un clip), con un poco de margen tras la última línea.
    const end = round(Math.min(start + 20, Math.max(clip.endSeconds, endOf(lines.length - 1)) + 1));
    setMarking({ index: 0, segment: { start, end } });
    setSelected(0);
    setPlayRequest((request) => request + 1);
  }

  /** La línea que suena acaba ahora: ese es su fin y el inicio de la siguiente. */
  function markEnd() {
    if (!marking) return;
    const now = player.current?.currentTime?.();
    const index = marking.index;
    if (now == null || now < lines[index].startSeconds + MIN_LINE_SECONDS) return;
    const at = round(now);
    setLines(
      lines.map((line, i) =>
        i === index
          ? { ...line, endSeconds: at }
          : i === index + 1
            ? { ...line, startSeconds: at }
            : line,
      ),
    );
    if (index + 1 < lines.length) {
      setMarking({ ...marking, index: index + 1 });
      setSelected(index + 1);
    } else {
      setMarking(null);
    }
  }

  function move(index: number, edge: 'start' | 'end', step: number) {
    const line = lines[index];
    const end = endOf(index);
    const moved =
      edge === 'start'
        ? {
            ...line,
            startSeconds: round(
              Math.max(0, Math.min(line.startSeconds + step, end - MIN_LINE_SECONDS)),
            ),
          }
        : {
            ...line,
            endSeconds: round(Math.max(end + step, line.startSeconds + MIN_LINE_SECONDS)),
          };
    setLines(lines.map((current, i) => (i === index ? moved : current)));
    playLine(index);
  }

  function save() {
    const ownEnds = lines.flatMap((line) => (line.endSeconds == null ? [] : [line.endSeconds]));
    onSubmit({
      collectionId: clip.collectionId,
      title: clip.title,
      youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
      // El clip sigue a sus líneas: empieza con la primera y llega hasta el fin más tardío.
      startSeconds: lines[0].startSeconds,
      endSeconds: Math.max(clip.endSeconds, ...ownEnds),
      transcript: lines.map((line) => line.text).join(' '),
      level: clip.level,
      accent: clip.accent,
      sourceName: clip.sourceName,
      sourceUrl: clip.sourceUrl,
      demo: clip.demo,
      hints: clip.hints,
      lines,
      timingReviewed: reviewed,
    });
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">Line timings</h2>
      <p className="text-sm text-slate-600">
        Play a line, move its start or end until it sounds complete, and save. Every change plays
        the line again. Lines marked “auto” end when the next one starts (plus {LINE_TAIL_SECONDS}{' '}
        s). Faster: “Mark while listening” plays the whole scene and you press when each line ends.
      </p>

      {/* Los segundos del clip no cambian mientras se edita: así el vídeo no se recarga. */}
      <YouTubeClipPlayer
        ref={player}
        videoId={videoId}
        startSeconds={clip.startSeconds}
        endSeconds={clip.endSeconds}
        segment={
          marking ? marking.segment : { start: lines[selected].startSeconds, end: endOf(selected) }
        }
      />

      {marking ? (
        <div
          className="flex flex-col gap-2 rounded-md border border-sky-300 bg-sky-50 p-3"
          role="status"
        >
          <p className="text-sm">
            Listening to the whole scene. Press the button (or Space) right when line{' '}
            {marking.index + 1} ends: <strong>“{lines[marking.index].text}”</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="button button-primary" onClick={markEnd} autoFocus>
              Line {marking.index + 1} ends now
            </button>
            <button type="button" className="button" onClick={() => setMarking(null)}>
              Stop
            </button>
          </div>
        </div>
      ) : (
        lines.length > 1 && (
          <button type="button" className="button self-start" onClick={startMarking}>
            Mark while listening
          </button>
        )
      )}

      <ol className="flex flex-col gap-3">
        {lines.map((line, index) => (
          <li
            key={index}
            aria-current={index === selected}
            className={`rounded-md border p-3 ${
              index === selected ? 'border-sky-600 bg-sky-50' : 'border-slate-200 bg-surface'
            }`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="button" onClick={() => playLine(index)}>
                Play line {index + 1}
              </button>
              <p className="font-medium">“{line.text}”</p>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(['start', 'end'] as const).map((edge) => (
                <div key={edge} className="flex flex-wrap items-center gap-2">
                  <span className="w-28 text-sm">
                    {edge === 'start' ? 'Start' : 'End'}{' '}
                    <strong>
                      {formatTime(edge === 'start' ? line.startSeconds : endOf(index))}
                    </strong>
                    {edge === 'end' && line.endSeconds == null && ' (auto)'}
                  </span>
                  {STEPS.map((step) => (
                    <button
                      key={step}
                      type="button"
                      className="button"
                      aria-label={`Line ${index + 1} ${edge} ${step > 0 ? '+' : '−'}${Math.abs(step)} s`}
                      onClick={() => move(index, edge, step)}
                    >
                      {step > 0 ? '+' : '−'}
                      {Math.abs(step)}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </li>
        ))}
      </ol>

      <label className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm">
        <input
          type="checkbox"
          checked={reviewed}
          onChange={(event) => setReviewed(event.target.checked)}
        />
        All lines sound right: mark this clip as reviewed (it leaves the “Pending” list)
      </label>

      <ErrorMessage error={error} />

      <div className="flex gap-3">
        <button type="button" className="button button-primary" disabled={isSaving} onClick={save}>
          {isSaving ? 'Saving…' : 'Save timings'}
        </button>
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}
