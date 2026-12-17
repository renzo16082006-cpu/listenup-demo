import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { createClip } from '../../api/admin';
import {
  ACCENTS,
  type Accent,
  type ClipInput,
  type Collection,
  LEVELS,
  type Level,
} from '../../types/clip';
import { groupIntoScenes, parseTranscript, type Scene } from '../../utils/transcript';
import { extractYouTubeId } from '../../utils/youtube';
import ClipForm, { type ClipFormValues, formatTime } from './ClipForm';
import { Icon } from '../Icon';

const MAX_SECONDS = 20;
const MAX_TRANSCRIPT = 300;

type Props = {
  collections: Collection[];
  onClose: () => void;
};

/** Datos que se piden una sola vez para todo el lote. */
type Batch = Pick<
  ClipFormValues,
  'youtubeUrl' | 'collectionId' | 'level' | 'accent' | 'sourceName' | 'sourceUrl'
>;

type Draft = Scene & { id: number };

/**
 * Alta rápida: el ADMIN pega líneas de una transcripción con marcas de tiempo y la app crea un
 * borrador de clip por línea. Cada borrador se revisa (y se corrige) en el formulario normal antes
 * de guardarlo; nada se guarda sin pasar por ahí.
 */
export default function TranscriptImport({ collections, onClose }: Props) {
  const queryClient = useQueryClient();
  const [batch, setBatch] = useState<Batch>({
    youtubeUrl: '',
    collectionId: String(collections[0]?.id ?? ''),
    level: 'A2',
    accent: 'US',
    sourceName: '',
    sourceUrl: '',
  });
  const [pasted, setPasted] = useState('');
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [reviewing, setReviewing] = useState<Draft | null>(null);

  const save = useMutation({
    mutationFn: (input: ClipInput) => createClip(input),
    onSuccess: () => {
      setDrafts((current) => current?.filter((draft) => draft.id !== reviewing?.id) ?? null);
      setReviewing(null);
      return queryClient.invalidateQueries({ queryKey: ['admin', 'clips'] });
    },
  });

  function set<Field extends keyof Batch>(field: Field, value: Batch[Field]) {
    setBatch((current) => ({ ...current, [field]: value }));
  }

  function createDrafts(event: FormEvent) {
    event.preventDefault();
    setDrafts(groupIntoScenes(parseTranscript(pasted)).map((scene, id) => ({ ...scene, id })));
  }

  function startReview(draft: Draft) {
    save.reset();
    setReviewing(draft);
  }

  if (reviewing !== null) {
    return (
      <ClipForm
        key={reviewing.id}
        collections={collections}
        draft={{
          ...batch,
          startSeconds: String(reviewing.startSeconds),
          endSeconds: reviewing.endSeconds === undefined ? '' : String(reviewing.endSeconds),
          transcript: reviewing.text,
          lines: reviewing.lines
            .map((line) => `${formatTime(line.startSeconds)} ${line.text}`)
            .join('\n'),
        }}
        error={save.error}
        isSaving={save.isPending}
        onSubmit={(input) => save.mutate(input)}
        onCancel={() => setReviewing(null)}
      />
    );
  }

  if (drafts !== null) {
    return (
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Drafts ({drafts.length})</h2>
          <button type="button" className="button" onClick={onClose}>
            Back to clips
          </button>
        </div>
        {drafts.length === 0 ? (
          <p className="rounded-md border border-dashed border-slate-300 p-6 text-center text-slate-600">
            No drafts left. Paste lines with timestamps, like “0:05 Hello there”.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {drafts.map((draft) => (
              <DraftItem
                key={draft.id}
                draft={draft}
                onReview={() => startReview(draft)}
                onRemove={() => setDrafts(drafts.filter((other) => other.id !== draft.id))}
              />
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <form onSubmit={createDrafts} className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">Import from transcript</h2>
      <p className="text-sm text-slate-600">
        Copy lines from YouTube’s “Show transcript” panel (or an official transcript) and paste them
        here. Consecutive lines are grouped into scenes of up to 20 seconds; each scene becomes a
        draft clip (the video stops after each line) that you check and save one by one. Automatic
        captions have no punctuation and may have mistakes.
      </p>

      <div>
        <label htmlFor="import-youtube-url" className="field-label">
          YouTube link
        </label>
        <input
          id="import-youtube-url"
          className="field-input"
          required
          value={batch.youtubeUrl}
          onChange={(event) => set('youtubeUrl', event.target.value)}
        />
        {batch.youtubeUrl.trim() !== '' && !extractYouTubeId(batch.youtubeUrl) && (
          <p className="mt-1 text-sm text-red-700">
            <Icon name="x" className="mr-1 size-4" /> This is not a YouTube video link.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="import-collection" className="field-label">
            Collection
          </label>
          <select
            id="import-collection"
            className="field-input"
            value={batch.collectionId}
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
          <label htmlFor="import-level" className="field-label">
            Level
          </label>
          <select
            id="import-level"
            className="field-input"
            value={batch.level}
            onChange={(event) => set('level', event.target.value as Level)}
          >
            {LEVELS.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="import-accent" className="field-label">
            Accent
          </label>
          <select
            id="import-accent"
            className="field-input"
            value={batch.accent}
            onChange={(event) => set('accent', event.target.value as Accent)}
          >
            {ACCENTS.map((accent) => (
              <option key={accent}>{accent}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="import-source-name" className="field-label">
            Source name
          </label>
          <input
            id="import-source-name"
            className="field-input"
            maxLength={100}
            required
            value={batch.sourceName}
            onChange={(event) => set('sourceName', event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="import-source-url" className="field-label">
            Source link
          </label>
          <input
            id="import-source-url"
            type="url"
            className="field-input"
            maxLength={500}
            required
            value={batch.sourceUrl}
            onChange={(event) => set('sourceUrl', event.target.value)}
          />
        </div>
      </div>

      <div>
        <label htmlFor="import-lines" className="field-label">
          Transcript lines with timestamps
        </label>
        <textarea
          id="import-lines"
          className="field-input font-mono text-sm"
          rows={10}
          placeholder={
            '0:05\nI was a government major\n0:09\nwhich means I had to write a lot of papers'
          }
          required
          value={pasted}
          onChange={(event) => setPasted(event.target.value)}
        />
      </div>

      <div className="flex gap-3">
        <button type="submit" className="button button-primary">
          Create drafts
        </button>
        <button type="button" className="button" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}

type DraftItemProps = {
  draft: Draft;
  onReview: () => void;
  onRemove: () => void;
};

function DraftItem({ draft, onReview, onRemove }: DraftItemProps) {
  const length = draft.endSeconds === undefined ? null : draft.endSeconds - draft.startSeconds;
  const warnings = [
    length === null && 'Set the end time (this is the last line).',
    length !== null &&
      length > MAX_SECONDS &&
      `Lasts ${length.toFixed(1)} s: make it ${MAX_SECONDS} s or less.`,
    draft.text.length > MAX_TRANSCRIPT &&
      `The sentence is longer than ${MAX_TRANSCRIPT} characters.`,
  ].filter(Boolean);

  return (
    <li className="rounded-md border border-slate-200 bg-surface p-4">
      <p className="font-medium">“{draft.text}”</p>
      <p className="mt-1 text-sm text-slate-600">
        {draft.startSeconds}–{draft.endSeconds ?? '?'} s
      </p>
      {warnings.map((warning) => (
        <p key={String(warning)} className="mt-1 text-sm text-amber-800">
          {warning}
        </p>
      ))}
      <div className="mt-3 flex gap-2">
        <button type="button" className="button button-primary" onClick={onReview}>
          Review and save
        </button>
        <button type="button" className="button button-danger" onClick={onRemove}>
          Discard
        </button>
      </div>
    </li>
  );
}
