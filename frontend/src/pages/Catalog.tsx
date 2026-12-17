import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { fetchClips } from '../api/clips';
import { fetchCollections } from '../api/collections';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import Layout from '../components/Layout';
import VideoGrid from '../components/VideoGrid';
import { ACCENTS, type Accent, type ClipFilters, LEVELS, type Level } from '../types/clip';
import { Icon } from '../components/Icon';

const CATALOG_PAGE_SIZE = 100;

/**
 * Catálogo de clips con filtros. Los filtros se guardan en la URL (`/clips?level=B1`), así se
 * conservan al recargar y se puede compartir el enlace.
 */
export default function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters: ClipFilters = {
    collection: Number(searchParams.get('collection')) || undefined,
    level: (searchParams.get('level') as Level) || undefined,
    accent: (searchParams.get('accent') as Accent) || undefined,
  };
  // En la URL las páginas empiezan en 1 (`?page=2` es la segunda); en la API, en 0.
  const page = Math.max(1, Number(searchParams.get('page')) || 1) - 1;
  const hasFilters = Boolean(filters.collection || filters.level || filters.accent);

  const collections = useQuery({ queryKey: ['collections'], queryFn: fetchCollections });
  // La imagen de cada serie en su botón: la miniatura de su primera escena.
  const allClips = useQuery({
    queryKey: ['clips', 'all'],
    queryFn: () => fetchClips({}, 0, CATALOG_PAGE_SIZE),
    staleTime: 10 * 60_000,
  });
  const seriesImage = new Map<string, string>();
  allClips.data?.items.forEach((clip) => {
    if (clip.youtubeVideoId && !seriesImage.has(clip.collectionName)) {
      seriesImage.set(clip.collectionName, clip.youtubeVideoId);
    }
  });
  const clips = useQuery({
    queryKey: ['clips', filters, page],
    // Muchas escenas por página: así las de un mismo vídeo salen juntas en su tarjeta.
    queryFn: () => fetchClips(filters, page, CATALOG_PAGE_SIZE),
  });

  /** Cambia un parámetro de la URL; al cambiar un filtro se vuelve a la primera página. */
  function setParam(name: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(name, value);
    } else {
      next.delete(name);
    }
    if (name !== 'page') {
      next.delete('page');
    }
    setSearchParams(next);
  }

  return (
    <Layout wide>
      <div className="text-center">
        <h1>Scenes</h1>
        <p className="text-slate-600">
          Short everyday scenes, split into parts. Listen and write what you hear.
          {clips.data &&
            ` ${clips.data.totalItems} ${clips.data.totalItems === 1 ? 'scene' : 'scenes'}${hasFilters ? ' match' : ''}.`}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {/* En el móvil, una sola fila que se desliza de lado (si no, las series ocupaban media
            pantalla); desde sm, varias filas. */}
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0"
          role="group"
          aria-label="Collections"
        >
          <SeriesButton
            label="All scenes"
            pressed={filters.collection === undefined}
            onClick={() => setParam('collection', '')}
          />
          {/* Las colecciones sin clips no llevan a nada (salvo la que ya esté elegida). */}
          {collections.data
            ?.filter(
              (collection) => collection.clipCount > 0 || collection.id === filters.collection,
            )
            .map((collection) => (
              <SeriesButton
                key={collection.id}
                label={collection.name}
                videoId={seriesImage.get(collection.name)}
                pressed={collection.id === filters.collection}
                onClick={() => setParam('collection', String(collection.id))}
              />
            ))}
        </div>

        <form
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2"
          aria-label="Filters"
        >
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Level
            <select
              className="field-input w-auto py-1"
              value={filters.level ?? ''}
              onChange={(event) => setParam('level', event.target.value)}
            >
              <option value="">All</option>
              {LEVELS.map((level) => (
                <option key={level}>{level}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Accent
            <select
              className="field-input w-auto py-1"
              value={filters.accent ?? ''}
              onChange={(event) => setParam('accent', event.target.value)}
            >
              <option value="">All</option>
              {ACCENTS.map((accent) => (
                <option key={accent} value={accent}>
                  {accent === 'OTHER' ? 'Other' : accent}
                </option>
              ))}
            </select>
          </label>
          {hasFilters && (
            <button
              type="button"
              className="text-sm font-medium text-blue-800 underline"
              onClick={() => setSearchParams(new URLSearchParams())}
            >
              Clear filters
            </button>
          )}
        </form>
      </div>

      {clips.isPending && <p role="status">Loading clips…</p>}
      {clips.isError && <ErrorMessage error={clips.error} />}
      {clips.data?.items.length === 0 && (
        <EmptyState
          icon="scenes"
          title="No scenes match"
          action={
            <button
              type="button"
              className="button button-primary"
              onClick={() => setSearchParams(new URLSearchParams())}
            >
              Clear filters
            </button>
          }
        >
          Try another level or accent, or see every collection.
        </EmptyState>
      )}

      {clips.data && clips.data.items.length > 0 && <VideoGrid clips={clips.data.items} />}

      {clips.data && clips.data.totalPages > 1 && (
        <nav className="flex items-center justify-center gap-4" aria-label="Pages">
          <button
            type="button"
            className="button"
            disabled={page === 0}
            onClick={() => setParam('page', page === 1 ? '' : String(page))}
          >
            <Icon name="arrowLeft" /> Previous
          </button>
          <span className="text-sm text-slate-600">
            Page {page + 1} of {clips.data.totalPages}
          </span>
          <button
            type="button"
            className="button"
            disabled={page >= clips.data.totalPages - 1}
            onClick={() => setParam('page', String(page + 2))}
          >
            Next <Icon name="arrowRight" />
          </button>
        </nav>
      )}
    </Layout>
  );
}

type SeriesButtonProps = {
  label: string;
  /** El vídeo de cuya miniatura sale la imagen de la serie. */
  videoId?: string;
  pressed: boolean;
  onClick: () => void;
};

function SeriesButton({ label, videoId, pressed, onClick }: SeriesButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border whitespace-nowrap py-1 pr-3.5 pl-1 text-sm font-medium transition-colors ${
        pressed
          ? 'border-blue-700 bg-blue-700 text-white'
          : 'border-slate-300 bg-surface text-slate-700 hover:bg-slate-100'
      } ${videoId ? '' : 'pl-3.5'}`}
    >
      {videoId && (
        <img
          src={`https://i.ytimg.com/vi/${videoId}/default.jpg`}
          alt=""
          loading="lazy"
          className="size-8 rounded-full bg-slate-200 object-cover"
        />
      )}
      {label}
    </button>
  );
}
