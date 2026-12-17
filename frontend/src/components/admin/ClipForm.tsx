import { type FormEvent, useState } from 'react';
import {
  ACCENTS,
  type Accent,
  type AdminClip,
  type ClipInput,
  type Collection,
  LEVELS,
  type Level,
} from '../../types/clip';
import { parseTranscript } from '../../utils/transcript';
import { extractYouTubeId } from '../../utils/youtube';
import ErrorMessage from '../ErrorMessage';
import YouTubeClipPlayer from '../YouTubeClipPlayer';
import { Icon } from '../Icon';

const MIN_SECONDS = 1;
const MAX_SECONDS = 20;

type Props = {
  collections: Collection[];
  /** Clip que se está editando; sin él, el formulario crea uno nuevo. */
  clip?: AdminClip;
  /** Valores con los que empieza un clip nuevo (los borradores de la importación). */
  draft?: Partial<ClipFormValues>;
  error: unknown;
  isSaving: boolean;
  onSubmit: (input: ClipInput) => void;
  onCancel: () => void;
};

/** Los campos numéricos se guardan como texto mientras se escriben y se convierten al enviar. */
export type ClipFormValues = {
  collectionId: string;
  /** Opcional: "At the café · scene 1". */
  title: string;
  youtubeUrl: string;
  startSeconds: string;
  endSeconds: string;
  transcript: string;
  /**
   * Líneas de la escena, una por renglón con su marca de tiempo ("0:22 Are you kidding?") o con
   * inicio y fin ("0:22-0:25.5 Are you kidding?").
   */
  lines: string;
  level: Level;
  accent: Accent;
  sourceName: string;
  sourceUrl: string;
  demo: boolean;
  /** No se edita aquí (se marca en el editor de tiempos), pero se conserva al guardar. */
  timingReviewed: boolean;
  hints: string;
};

function initialState(
  collections: Collection[],
  clip?: AdminClip,
  draft?: Partial<ClipFormValues>,
): ClipFormValues {
  if (!clip) {
    return {
      collectionId: String(collections[0]?.id ?? ''),
      title: '',
      youtubeUrl: '',
      startSeconds: '',
      endSeconds: '',
      transcript: '',
      lines: '',
      level: 'A2',
      accent: 'US',
      sourceName: '',
      sourceUrl: '',
      demo: false,
      timingReviewed: false,
      hints: '',
      ...draft,
    };
  }
  return {
    collectionId: String(clip.collectionId),
    title: clip.title ?? '',
    youtubeUrl: clip.youtubeVideoId ? `https://www.youtube.com/watch?v=${clip.youtubeVideoId}` : '',
    startSeconds: String(clip.startSeconds),
    endSeconds: String(clip.endSeconds),
    transcript: clip.transcript,
    lines: clip.lines
      .map((line) => {
        const end = line.endSeconds == null ? '' : `-${formatTime(line.endSeconds)}`;
        return `${formatTime(line.startSeconds)}${end} ${line.text}`;
      })
      .join('\n'),
    level: clip.level,
    accent: clip.accent,
    sourceName: clip.sourceName,
    sourceUrl: clip.sourceUrl,
    demo: clip.demo,
    timingReviewed: clip.timingReviewed,
    hints: clip.hints.join(', '),
  };
}

/** 82.5 → "1:22.50": el mismo formato que la transcripción de YouTube. */
export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  const text = Number.isInteger(rest) ? String(rest) : rest.toFixed(2);
  return `${minutes}:${rest < 10 ? '0' : ''}${text}`;
}

function toInput(form: ClipFormValues): ClipInput {
  const lines = parseTranscript(form.lines).map(({ startSeconds, exactEndSeconds, text }) => ({
    startSeconds,
    endSeconds: exactEndSeconds ?? null,
    text,
  }));
  return {
    lines,
    collectionId: Number(form.collectionId),
    title: form.title.trim() || null,
    youtubeUrl: form.youtubeUrl.trim(),
    startSeconds: Number(form.startSeconds),
    endSeconds: Number(form.endSeconds),
    // Con líneas, la transcripción son las líneas unidas (el backend hace lo mismo).
    transcript: lines.length > 0 ? lines.map((line) => line.text).join(' ') : form.transcript,
    level: form.level,
    accent: form.accent,
    sourceName: form.sourceName,
    sourceUrl: form.sourceUrl,
    demo: form.demo,
    timingReviewed: form.timingReviewed,
    hints: form.hints
      .split(',')
      .map((hint) => hint.trim())
      .filter(Boolean),
  };
}

export default function ClipForm({
  collections,
  clip,
  draft,
  error,
  isSaving,
  onSubmit,
  onCancel,
}: Props) {
  const [form, setForm] = useState(() => initialState(collections, clip, draft));
  const [showPreview, setShowPreview] = useState(false);

  function set<Field extends keyof ClipFormValues>(field: Field, value: ClipFormValues[Field]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit(toInput(form));
  }

  const videoId = extractYouTubeId(form.youtubeUrl);
  const start = Number(form.startSeconds);
  const end = Number(form.endSeconds);
  const hasTimes = form.startSeconds !== '' && form.endSeconds !== '';
  const length = end - start;
  const lengthIsValid = length >= MIN_SECONDS && length <= MAX_SECONDS;
  const canPreview = videoId !== null && hasTimes && lengthIsValid;
  const hasLines = parseTranscript(form.lines).length > 0;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">{clip ? 'Edit clip' : 'New clip'}</h2>

      <div>
        <label htmlFor="clip-youtube-url" className="field-label">
          YouTube link (optional)
        </label>
        <input
          id="clip-youtube-url"
          className="field-input"
          placeholder="https://www.youtube.com/watch?v=…"
          aria-describedby="clip-youtube-help"
          value={form.youtubeUrl}
          onChange={(event) => set('youtubeUrl', event.target.value)}
        />
        {form.youtubeUrl.trim() === '' && (
          <p id="clip-youtube-help" className="mt-1 text-sm text-slate-600">
            Without a link, the scene is read aloud by the browser's voice.
          </p>
        )}
        {videoId && (
          <p className="mt-1 text-sm text-emerald-800">
            <Icon name="check" className="mr-1 size-4" /> Video ID: <code>{videoId}</code>
          </p>
        )}
        {!videoId && form.youtubeUrl.trim() !== '' && (
          <p className="mt-1 text-sm text-red-700">
            <Icon name="x" className="mr-1 size-4" /> This is not a YouTube video link.
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="clip-start" className="field-label">
            Start (seconds)
          </label>
          <input
            id="clip-start"
            type="number"
            min="0"
            step="0.01"
            required
            className="field-input"
            value={form.startSeconds}
            onChange={(event) => set('startSeconds', event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="clip-end" className="field-label">
            End (seconds)
          </label>
          <input
            id="clip-end"
            type="number"
            min="0"
            step="0.01"
            required
            className="field-input"
            value={form.endSeconds}
            onChange={(event) => set('endSeconds', event.target.value)}
          />
        </div>
      </div>
      {hasTimes && (
        <p className={`-mt-2 text-sm ${lengthIsValid ? 'text-slate-600' : 'text-red-700'}`}>
          {lengthIsValid
            ? `Clip length: ${length.toFixed(2)} s`
            : `The clip must last between ${MIN_SECONDS} and ${MAX_SECONDS} seconds.`}
        </p>
      )}

      <div>
        <button
          type="button"
          className="button"
          disabled={!canPreview}
          onClick={() => setShowPreview(true)}
        >
          <Icon name="play" /> Preview clip
        </button>
        {showPreview && canPreview && (
          <div className="mt-3">
            {/* El mismo reproductor que verá el usuario: corta en los segundos exactos. */}
            <YouTubeClipPlayer videoId={videoId} startSeconds={start} endSeconds={end} />
          </div>
        )}
      </div>

      <div>
        <label htmlFor="clip-transcript" className="field-label">
          Transcript (the exact sentence)
        </label>
        <textarea
          id="clip-transcript"
          className="field-input"
          rows={2}
          maxLength={300}
          required={!hasLines}
          disabled={hasLines}
          value={hasLines ? 'Built from the lines below.' : form.transcript}
          onChange={(event) => set('transcript', event.target.value)}
        />
      </div>

      <div>
        <label htmlFor="clip-lines" className="field-label">
          Lines (optional: the video stops after each one)
        </label>
        <textarea
          id="clip-lines"
          className="field-input font-mono text-sm"
          rows={4}
          placeholder={"0:22-0:23.8 Have you seen my keys?\n0:24 I think they're on the table."}
          value={form.lines}
          onChange={(event) => set('lines', event.target.value)}
        />
        <p className="mt-1 text-sm text-slate-600">
          One line per sentence, starting with the second it starts. Add the end to cut it exactly
          there (<code>0:22-0:23.8</code>); without it, the line plays until the next one starts.
          The first line must start with the clip.
        </p>
      </div>

      <div>
        <label htmlFor="clip-hints" className="field-label">
          Hints (words separated by commas)
        </label>
        <input
          id="clip-hints"
          className="field-input"
          placeholder="secret, tell"
          value={form.hints}
          onChange={(event) => set('hints', event.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="clip-collection" className="field-label">
            Collection
          </label>
          <select
            id="clip-collection"
            className="field-input"
            required
            value={form.collectionId}
            onChange={(event) => set('collectionId', event.target.value)}
          >
            {collections.map((collection) => (
              <option key={collection.id} value={collection.id}>
                {collection.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="clip-level" className="field-label">
            Level
          </label>
          <select
            id="clip-level"
            className="field-input"
            value={form.level}
            onChange={(event) => set('level', event.target.value as Level)}
          >
            {LEVELS.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="clip-accent" className="field-label">
            Accent
          </label>
          <select
            id="clip-accent"
            className="field-input"
            value={form.accent}
            onChange={(event) => set('accent', event.target.value as Accent)}
          >
            {ACCENTS.map((accent) => (
              <option key={accent}>{accent}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="clip-title" className="field-label">
          Title (optional)
        </label>
        <input
          id="clip-title"
          className="field-input"
          placeholder="At the café · scene 1"
          maxLength={120}
          value={form.title}
          onChange={(event) => set('title', event.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="clip-source-name" className="field-label">
            Source name
          </label>
          <input
            id="clip-source-name"
            className="field-input"
            placeholder="VOA Learning English"
            maxLength={100}
            required
            value={form.sourceName}
            onChange={(event) => set('sourceName', event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="clip-source-url" className="field-label">
            Source link
          </label>
          <input
            id="clip-source-url"
            type="url"
            className="field-input"
            placeholder="https://…"
            maxLength={500}
            required={form.youtubeUrl.trim() !== ''}
            value={form.sourceUrl}
            onChange={(event) => set('sourceUrl', event.target.value)}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={form.demo}
          onChange={(event) => set('demo', event.target.checked)}
        />
        Demo clip (guests can try it without an account)
      </label>

      <ErrorMessage error={error} />

      <div className="flex gap-3">
        <button type="submit" className="button button-primary" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save clip'}
        </button>
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
