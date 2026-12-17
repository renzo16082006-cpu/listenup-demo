import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { Clip } from '../types/clip';
import { groupByVideo, type VideoGroup } from '../utils/clipGroups';
import { levelColor } from '../utils/levelColor';
import VoiceThumbnail from './VoiceThumbnail';

type Props = {
  clips: Clip[];
  /** Se añade a cada enlace, por ejemplo `?list=review` para seguir con la lista del repaso. */
  linkSuffix?: string;
};

/**
 * Rejilla con una tarjeta por vídeo y un botón por escena: once escenas del mismo vídeo ocupan una
 * tarjeta, no once filas. No muestra la frase de ningún clip: sería hacer trampa.
 */
export default function VideoGrid({ clips, linkSuffix = '' }: Props) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2">
      {groupByVideo(clips).map((group) => (
        <VideoCard key={group.videoId} group={group} linkSuffix={linkSuffix} />
      ))}
    </ul>
  );
}

function VideoCard({ group, linkSuffix }: { group: VideoGroup; linkSuffix: string }) {
  const { user } = useAuth();
  const { scenes } = group;
  const linkTo = (clip: Clip) => `/practice/${clip.id}${linkSuffix}`;
  // Rango de niveles: "B1" o "A2–C1" (los niveles CEFR se ordenan bien como texto).
  const levels = [...new Set(scenes.map(({ clip }) => clip.level))].sort();
  const levelRange = levels.length > 1 ? `${levels[0]}–${levels.at(-1)}` : levels[0];
  const freeScenes = scenes.filter(({ clip }) => clip.demo);

  return (
    <li className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-surface">
      <Link
        to={linkTo(scenes[0].clip)}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block overflow-hidden"
      >
        {/* hqdefault: la miniatura grande (con franjas negras que recorta object-cover). */}
        {group.videoId ? (
          <img
            src={`https://i.ytimg.com/vi/${group.videoId}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            className="aspect-video w-full bg-slate-200 object-cover transition-transform duration-300 ease-(--ease-out) hover:scale-[1.03]"
          />
        ) : (
          <VoiceThumbnail className="w-full" label={group.title} />
        )}
        <span
          className={`absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm ring-1 ${levelColor(levelRange)}`}
        >
          {levelRange}
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <Link to={linkTo(scenes[0].clip)} className="leading-snug font-medium hover:underline">
          {group.title}
        </Link>
        <p className="text-sm text-slate-600">
          {group.collectionName} ·{' '}
          {/* Escena de voz: va sola, se dicen sus partes. Con una sola escena de un vídeo (por
              ejemplo, al filtrar por nivel) se dice cuál es. */}
          {group.videoId === null
            ? `${scenes[0].clip.lines.length} parts`
            : scenes.length === 1
              ? `scene ${scenes[0].number}`
              : `${scenes.length} scenes`}
        </p>
        {scenes.length > 1 && (
          <div className="mt-auto flex flex-wrap gap-2 sm:gap-1" role="group" aria-label="Scenes">
            {scenes.map(({ clip, number }) => (
              <Link
                key={clip.id}
                to={linkTo(clip)}
                aria-label={`${group.title}, scene ${number}${
                  !user && !clip.demo ? ' (guest session needed)' : ''
                }`}
                title={`Scene ${number} · ${clip.lines.length} parts · level ${clip.level}`}
                className={`flex size-11 items-center justify-center rounded-md border sm:size-8 text-sm font-medium transition-colors hover:bg-slate-100 ${
                  !user && clip.demo
                    ? 'border-emerald-500 text-emerald-700'
                    : !user
                      ? // Para invitados, las que piden cuenta van con borde discontinuo y más claras.
                        'border-dashed border-slate-300 text-slate-500'
                      : 'border-slate-300 text-slate-700'
                }`}
              >
                {number}
              </Link>
            ))}
          </div>
        )}
        {/* Solo para invitados: con sesión todas las escenas se pueden practicar. */}
        {!user && (
          <p className={`text-xs ${freeScenes.length ? 'text-emerald-700' : 'text-slate-500'}`}>
            {freeScenes.length
              ? group.videoId === null
                ? 'Free demo'
                : `Free demo: scene ${freeScenes.map(({ number }) => number).join(', ')}`
              : 'Try it as a guest'}
          </p>
        )}
      </div>
    </li>
  );
}
