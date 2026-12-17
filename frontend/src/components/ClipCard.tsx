import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { Clip } from '../types/clip';
import { Typed } from './Typewriter';
import VoiceThumbnail from './VoiceThumbnail';

/** Clases de la lista que agrupa las filas de clips: un solo marco con líneas entre filas. */
export const CLIP_LIST_CLASS =
  'divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-surface';

type Props = {
  clip: Clip;
  /** Texto si el clip no tiene título, por ejemplo "Demo 1" o "Clip 12". */
  title: string;
  to: string;
};

/** "0:14": la duración del clip en minutos y segundos. */
function formatDuration(seconds: number): string {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * Fila de la lista de clips con la miniatura del vídeo (la sirve YouTube). No muestra la frase del
 * clip: sería hacer trampa.
 */
export default function ClipCard({ clip, title, to }: Props) {
  const { user } = useAuth();
  const parts = clip.lines.length;

  return (
    <Link to={to} className="flex items-center gap-3 p-3 transition-colors hover:bg-slate-100">
      {clip.youtubeVideoId ? (
        <img
          src={`https://i.ytimg.com/vi/${clip.youtubeVideoId}/mqdefault.jpg`}
          alt=""
          loading="lazy"
          className="aspect-video w-24 shrink-0 rounded bg-slate-200 object-cover sm:w-32"
        />
      ) : (
        <VoiceThumbnail className="w-24 shrink-0 rounded sm:w-32" />
      )}
      <div className="min-w-0 flex-1">
        {/* Sin escribirse letra a letra: dentro de un "truncate" se quedaba en "..." en el móvil. */}
        <p className="truncate font-medium">{clip.title ?? title}</p>
        <p className="text-sm text-slate-600">
          <Typed
            text={`${clip.collectionName} · ${parts} ${parts === 1 ? 'part' : 'parts'} · ${formatDuration(clip.endSeconds - clip.startSeconds)}${clip.accent !== 'OTHER' ? ` · ${clip.accent}` : ''}`}
          />
        </p>
        {/* Solo para invitados: con sesión todos los clips se pueden practicar. */}
        {!user && (
          <p className={`text-xs ${clip.demo ? 'text-emerald-700' : 'text-slate-500'}`}>
            <Typed text={clip.demo ? 'Free demo' : 'Try it as a guest'} />
          </p>
        )}
      </div>
      <span
        className="shrink-0 rounded border border-slate-300 px-1.5 py-0.5 text-xs font-semibold text-slate-700"
        title={`Level ${clip.level}`}
      >
        <Typed text={clip.level} />
      </span>
    </Link>
  );
}
