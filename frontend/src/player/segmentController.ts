/** Lo que el controlador necesita del reproductor de YouTube (así se puede probar con uno falso). */
export type SegmentPlayer = {
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  pauseVideo(): void;
  getCurrentTime(): number;
  setPlaybackRate(rate: number): void;
};

export const PLAYBACK_RATES = [1, 0.75, 0.5] as const;
export type PlaybackRate = (typeof PLAYBACK_RATES)[number];

/** Cada cuánto se comprueba si el vídeo ha llegado al final del fragmento. */
const CHECK_INTERVAL_MS = 50;

/** Margen para aceptar una posición un poco anterior al inicio (los saltos no son exactos). */
const START_TOLERANCE_SECONDS = 1;

/**
 * Hace que un vídeo de YouTube se comporte como un clip: solo se oye el fragmento
 * `[start, end]`. YouTube no tiene un "para en el segundo X" exacto, así que mientras el vídeo
 * suena se consulta su posición muchas veces por segundo y se pausa al llegar al final.
 */
export class SegmentController {
  private readonly player: SegmentPlayer;
  private start: number;
  private end: number;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(player: SegmentPlayer, start: number, end: number) {
    this.player = player;
    this.start = start;
    this.end = end;
  }

  /** Cambia el fragmento (por ejemplo, a la siguiente frase de la escena) sin recrear el vídeo. */
  setSegment(start: number, end: number): void {
    this.dispose();
    this.start = start;
    this.end = end;
  }

  playFromStart(): void {
    this.playFrom(this.start);
  }

  /** El segundo del vídeo que suena ahora. */
  currentTime(): number {
    return this.player.getCurrentTime();
  }

  /** Vuelve a reproducir los últimos segundos oídos, sin salir del fragmento. */
  rewind(seconds: number): void {
    const position = Math.min(this.player.getCurrentTime(), this.end);
    this.playFrom(Math.max(this.start, position - seconds));
  }

  setRate(rate: PlaybackRate): void {
    this.player.setPlaybackRate(rate);
  }

  /**
   * Hay que llamarlo cuando YouTube avisa de que el vídeo empieza a sonar. Cubre el caso de que
   * el usuario pulse sobre el propio vídeo: si está fuera del fragmento, lo devuelve al inicio.
   */
  handlePlaying(): void {
    const position = this.player.getCurrentTime();
    if (position >= this.end || position < this.start - START_TOLERANCE_SECONDS) {
      this.player.seekTo(this.start, true);
    }
    this.watchForEnd();
  }

  /** Deja de vigilar el vídeo. Hay que llamarlo al desmontar el reproductor. */
  dispose(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private playFrom(seconds: number): void {
    this.player.seekTo(seconds, true);
    this.player.playVideo();
    this.watchForEnd();
  }

  private watchForEnd(): void {
    this.dispose();
    this.timer = setInterval(() => {
      if (this.player.getCurrentTime() >= this.end) {
        this.player.pauseVideo();
        this.dispose();
      }
    }, CHECK_INTERVAL_MS);
  }
}
