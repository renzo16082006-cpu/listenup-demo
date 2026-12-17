const SCRIPT_URL = 'https://www.youtube.com/iframe_api';

let loading: Promise<typeof YT> | null = null;

/**
 * Carga el script de la YouTube IFrame Player API una sola vez, aunque lo pidan varios
 * reproductores. YouTube avisa de que está listo llamando a `window.onYouTubeIframeAPIReady`.
 */
export function loadYouTubeApi(): Promise<typeof YT> {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  loading ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.onerror = () => {
      loading = null;
      reject(new Error('Could not load the YouTube player'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/**
 * Quita los subtítulos de YouTube: si el usuario los tiene activados en su cuenta, verlos sería
 * hacer trampa. YouTube vuelve a cargarlos a veces al reproducir, por eso se llama más de una vez.
 */
export function hideCaptions(player: YT.Player) {
  try {
    player.unloadModule?.('captions');
    player.unloadModule?.('cc');
  } catch {
    // Si YouTube cambia esta función, queda la franja difuminada sobre el vídeo.
  }
}
