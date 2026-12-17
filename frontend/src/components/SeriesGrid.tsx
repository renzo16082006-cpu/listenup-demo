import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchCollections } from '../api/collections';
import { Typed } from './Typewriter';

/** Tarjetas de las colecciones que tienen clips; cada una abre el catálogo filtrado. */
export default function SeriesGrid() {
  const collections = useQuery({ queryKey: ['collections'], queryFn: fetchCollections });
  const withClips = collections.data?.filter((collection) => collection.clipCount > 0) ?? [];

  if (withClips.length === 0) {
    return null;
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {withClips.map((collection) => (
        <li key={collection.id}>
          <Link
            to={`/clips?collection=${collection.id}`}
            className="flex h-full flex-col gap-1 rounded-lg border border-slate-200 bg-surface p-4 transition-colors duration-150 hover:border-slate-400"
          >
            <span className="font-display text-lg font-semibold">
              <Typed text={collection.name} speed={40} />
            </span>
            <span className="text-sm text-slate-600">
              <Typed
                text={`${collection.clipCount} ${collection.clipCount === 1 ? 'scene' : 'scenes'}`}
              />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
