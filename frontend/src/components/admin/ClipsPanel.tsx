import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { createClip, deleteClip, fetchAdminClips, updateClip } from '../../api/admin';
import { fetchCollections } from '../../api/collections';
import type { AdminClip, ClipInput } from '../../types/clip';
import ErrorMessage from '../ErrorMessage';
import ClipForm from './ClipForm';
import LineTimingEditor from './LineTimingEditor';
import TranscriptImport from './TranscriptImport';
import { Icon } from '../Icon';

/**
 * Qué se está editando: nada, un clip nuevo, uno que ya existe, los tiempos de las líneas de uno
 * que ya existe o una importación por lotes.
 */
type Editing = null | 'new' | 'import' | AdminClip | { timingsOf: AdminClip };

/** Filtro de la lista según si los tiempos de las líneas ya están revisados. */
const FILTERS = {
  all: { label: 'All', timingReviewed: undefined },
  pending: { label: 'Timing pending', timingReviewed: false },
  reviewed: { label: 'Timing reviewed', timingReviewed: true },
} as const;
type TimingFilter = keyof typeof FILTERS;

export default function ClipsPanel() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Editing>(null);
  const [filter, setFilter] = useState<TimingFilter>('all');

  const clips = useQuery({
    queryKey: ['admin', 'clips', page, filter],
    queryFn: () => fetchAdminClips(page, FILTERS[filter].timingReviewed),
  });
  const collections = useQuery({ queryKey: ['collections'], queryFn: fetchCollections });

  const refreshClips = () => queryClient.invalidateQueries({ queryKey: ['admin', 'clips'] });

  const save = useMutation({
    mutationFn: (input: ClipInput) => {
      if (typeof editing !== 'object' || editing === null) {
        return createClip(input);
      }
      return updateClip('timingsOf' in editing ? editing.timingsOf.id : editing.id, input);
    },
    onSuccess: () => {
      setEditing(null);
      return refreshClips();
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => deleteClip(id),
    onSuccess: refreshClips,
  });

  function startEditing(target: Editing) {
    save.reset();
    setEditing(target);
  }

  function confirmDelete(clip: AdminClip) {
    if (window.confirm(`Delete this clip?\n\n"${clip.transcript}"`)) {
      remove.mutate(clip.id);
    }
  }

  if (clips.isPending || collections.isPending) {
    return <p role="status">Loading clips…</p>;
  }
  if (clips.isError || collections.isError) {
    return <ErrorMessage error={clips.error ?? collections.error} />;
  }

  if (editing === 'import') {
    return <TranscriptImport collections={collections.data} onClose={() => setEditing(null)} />;
  }

  if (editing !== null && typeof editing === 'object' && 'timingsOf' in editing) {
    return (
      <LineTimingEditor
        key={editing.timingsOf.id}
        clip={editing.timingsOf}
        // Solo los clips con vídeo tienen el botón "Line timings".
        videoId={editing.timingsOf.youtubeVideoId ?? ''}
        error={save.error}
        isSaving={save.isPending}
        onSubmit={(input) => save.mutate(input)}
        onCancel={() => setEditing(null)}
      />
    );
  }

  if (editing !== null) {
    return (
      <ClipForm
        // La clave reinicia el formulario al pasar de un clip a otro.
        key={editing === 'new' ? 'new' : editing.id}
        collections={collections.data}
        clip={editing === 'new' ? undefined : editing}
        error={save.error}
        isSaving={save.isPending}
        onSubmit={(input) => save.mutate(input)}
        onCancel={() => setEditing(null)}
      />
    );
  }

  const { items, totalItems, totalPages } = clips.data;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Clips ({totalItems})</h2>
        <div className="flex gap-2">
          <button
            type="button"
            className="button"
            disabled={collections.data.length === 0}
            onClick={() => startEditing('import')}
          >
            Import from transcript
          </button>
          <button
            type="button"
            className="button button-primary"
            disabled={collections.data.length === 0}
            onClick={() => startEditing('new')}
          >
            + New clip
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by timing">
        {(Object.keys(FILTERS) as TimingFilter[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            className={`button px-3 py-1 ${filter === key ? 'border-blue-700 text-blue-800' : ''}`}
            onClick={() => {
              setFilter(key);
              setPage(0);
            }}
          >
            {FILTERS[key].label}
          </button>
        ))}
      </div>

      <ErrorMessage error={remove.error} />

      {items.length === 0 ? (
        <p className="rounded-md border border-dashed border-slate-300 p-6 text-center text-slate-600">
          There are no clips yet. Add the first one with “New clip”.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((clip) => (
            <li key={clip.id} className="rounded-md border border-slate-200 bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium">“{clip.transcript}”</p>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                    clip.timingReviewed
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {clip.timingReviewed ? 'Timing reviewed' : 'Timing pending'}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {clip.collectionName} · {clip.level} · {clip.accent} · {clip.startSeconds}–
                {clip.endSeconds} s · {clip.youtubeVideoId ?? 'Voice scene'}
                {clip.demo && ' · Demo'}
              </p>
              <div className="mt-3 flex gap-2">
                <button type="button" className="button" onClick={() => startEditing(clip)}>
                  Edit
                </button>
                {/* Una escena de voz no tiene vídeo: no hay tiempos que ajustar de oído. */}
                {clip.youtubeVideoId !== null && (
                  <button
                    type="button"
                    className="button"
                    onClick={() => startEditing({ timingsOf: clip })}
                  >
                    Line timings
                  </button>
                )}
                <button
                  type="button"
                  className="button button-danger"
                  disabled={remove.isPending}
                  onClick={() => confirmDelete(clip)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 && (
        <nav className="flex items-center justify-center gap-4" aria-label="Pages">
          <button
            type="button"
            className="button"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            <Icon name="arrowLeft" /> Previous
          </button>
          <span className="text-sm text-slate-600">
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            className="button"
            disabled={page >= totalPages - 1}
            onClick={() => setPage(page + 1)}
          >
            Next <Icon name="arrowRight" />
          </button>
        </nav>
      )}
    </section>
  );
}
