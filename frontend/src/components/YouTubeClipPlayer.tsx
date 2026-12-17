import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { PLAYBACK_RATES, type PlaybackRate, SegmentController } from '../player/segmentController';
import { hideCaptions, loadYouTubeApi } from '../player/youtubeApi';
import { Icon } from './Icon';

const REWIND_SECONDS = 2;

const YOUTUBE_STATE_PLAYING = 1;

/** Acciones que la página puede pedirle al reproductor (para los atajos de teclado). */
export type ClipPlayerHandle = {
  play: () => void;
  /** El segundo que suena ahora, o null si el vídeo aún no está listo. */
  currentTime?: () => number | null;
};

type Props = {
  videoId: string;
  startSeconds: number;
  endSeconds: number;
  /**
   * Trozo que suena ahora (una frase de la escena). Si no se indica, es el clip entero. Cambiarlo no
   * recarga el vídeo.
   */
  segment?: { start: number; end: number };
  /** Se llama cada vez que el usuario vuelve a escuchar el clip (no en la primera escucha). */
  onReplay?: () => void;
};

type Status = 'loading' | 'ready' | 'error';

/**
 * Reproductor de un clip: incrusta el vídeo de YouTube y solo deja oír el fragmento
 * `[startSeconds, endSeconds]`. No se descarga ni se aloja nada: el vídeo lo sirve YouTube.
 */
const YouTubeClipPlayer = forwardRef<ClipPlayerHandle, Props>(function YouTubeClipPlayer(
  { videoId, startSeconds, endSeconds, segment, onReplay },
  ref,
) {
  const segmentStart = segment?.start ?? startSeconds;
  const segmentEnd = segment?.end ?? endSeconds;
  // El reproductor se crea una vez; al estar listo lee de aquí el trozo que toca.
  const currentSegment = useRef({ start: segmentStart, end: segmentEnd });
  const frame = useRef<HTMLDivElement>(null);
  const controller = useRef<SegmentController | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  // Trozo que ya se ha escuchado: la primera escucha de cada frase no cuenta como repetición.
  const [playedSegment, setPlayedSegment] = useState<string | null>(null);
  const [rate, setRate] = useState<PlaybackRate>(1);
  const segmentKey = `${segmentStart}-${segmentEnd}`;
  const hasPlayed = playedSegment === segmentKey;

  useEffect(() => {
    let cancelled = false;
    let player: YT.Player | null = null;
    // YouTube sustituye el elemento que recibe por un iframe. Se le da uno creado a mano para
    // que no toque los elementos que controla React.
    const mount = document.createElement('div');
    frame.current!.appendChild(mount);

    loadYouTubeApi()
      .then((api) => {
        if (cancelled) {
          return;
        }
        player = new api.Player(mount, {
          videoId,
          // Se usa el dominio normal (www.youtube.com). youtube-nocookie.com pone menos cookies,
          // pero algunas redes (p. ej. de centros educativos) no lo resuelven y el vídeo no carga.
          playerVars: {
            start: Math.floor(startSeconds),
            controls: 0,
            disablekb: 1,
            rel: 0,
            playsinline: 1,
            iv_load_policy: 3,
            cc_load_policy: 0,
          },
          events: {
            onReady: (event) => {
              hideCaptions(event.target);
              const { start, end } = currentSegment.current;
              controller.current = new SegmentController(event.target, start, end);
              setStatus('ready');
            },
            onStateChange: (event) => {
              if (event.data === YOUTUBE_STATE_PLAYING) {
                hideCaptions(event.target);
                controller.current?.handlePlaying();
              }
            },
          },
        });
      })
      .catch(() => setStatus('error'));

    return () => {
      cancelled = true;
      controller.current?.dispose();
      controller.current = null;
      player?.destroy();
      mount.remove();
    };
  }, [videoId, startSeconds, endSeconds]);

  useEffect(() => {
    currentSegment.current = { start: segmentStart, end: segmentEnd };
    controller.current?.setSegment(segmentStart, segmentEnd);
  }, [segmentStart, segmentEnd]);

  function play() {
    if (!controller.current) {
      return;
    }
    controller.current.playFromStart();
    if (hasPlayed) {
      onReplay?.();
    }
    setPlayedSegment(segmentKey);
  }

  function slowDown() {
    const next = PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(rate) + 1) % PLAYBACK_RATES.length];
    controller.current?.setRate(next);
    setRate(next);
  }

  useImperativeHandle(ref, () => ({
    play,
    currentTime: () => controller.current?.currentTime() ?? null,
  }));

  const isReady = status === 'ready';

  return (
    // El ancho máximo limita el alto del vídeo a ~40 % de la pantalla (así los huecos se ven sin
    // bajar); los controles van debajo con el mismo ancho que el vídeo.
    <div className="mx-auto flex w-full flex-col gap-3" style={{ maxWidth: 'calc(40vh * 16 / 9)' }}>
      <div className="relative w-full">
        <div
          ref={frame}
          className="aspect-video w-full overflow-hidden rounded-lg bg-black [&>iframe]:h-full [&>iframe]:w-full"
        />
        {/* Franja difuminada donde YouTube pinta los subtítulos, por si alguno se cuela. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 rounded-b-lg backdrop-blur-md"
        />
      </div>
      {status === 'loading' && (
        <p role="status" className="text-sm text-slate-600">
          Loading the video…
        </p>
      )}
      {status === 'error' && (
        <p role="alert" className="text-sm text-red-700">
          <Icon name="x" className="mr-1 size-4" /> The video could not be loaded. Check your
          connection and reload the page.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="button button-primary min-w-24"
          disabled={!isReady}
          onClick={play}
        >
          {hasPlayed ? 'Replay' : 'Play'}
        </button>
        <span className="flex-1" />
        <button
          type="button"
          className="button"
          disabled={!isReady || !hasPlayed}
          onClick={() => controller.current?.rewind(REWIND_SECONDS)}
        >
          Back {REWIND_SECONDS} s
        </button>
        <button
          type="button"
          className="button"
          disabled={!isReady}
          aria-label={`Speed ${rate}×. Change speed`}
          onClick={slowDown}
        >
          Speed {rate}×
        </button>
      </div>
    </div>
  );
});

export default YouTubeClipPlayer;
