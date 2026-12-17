/**
 * Tipos mínimos de la YouTube IFrame Player API: solo lo que usa esta app.
 * Documentación: https://developers.google.com/youtube/iframe_api_reference
 */
declare namespace YT {
  type PlayerEvent = { target: Player; data: number };

  type PlayerOptions = {
    videoId: string;
    host?: string;
    playerVars?: Record<string, string | number>;
    events?: {
      onReady?: (event: PlayerEvent) => void;
      onStateChange?: (event: PlayerEvent) => void;
    };
  };

  class Player {
    constructor(element: HTMLElement, options: PlayerOptions);
    seekTo(seconds: number, allowSeekAhead: boolean): void;
    playVideo(): void;
    pauseVideo(): void;
    getCurrentTime(): number;
    setPlaybackRate(rate: number): void;
    /** No documentado, pero estable desde hace años: descarga módulos como los subtítulos. */
    unloadModule?(module: string): void;
    destroy(): void;
  }
}

interface Window {
  YT?: typeof YT;
  onYouTubeIframeAPIReady?: () => void;
}
