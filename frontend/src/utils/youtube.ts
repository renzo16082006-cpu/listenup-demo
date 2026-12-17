const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = ['youtube.com', 'youtube-nocookie.com'];
const PATHS_WITH_ID = ['embed', 'shorts', 'live', 'v'];

/**
 * Extrae el identificador de un vídeo de YouTube de una URL (o lo devuelve tal cual si ya es un
 * identificador). Devuelve `null` si el texto no es un vídeo de YouTube.
 *
 * El backend repite esta comprobación al guardar (YouTubeUrlParser): aquí solo sirve para
 * previsualizar el clip antes de enviarlo.
 */
export function extractYouTubeId(input: string): string | null {
  const text = input.trim();
  if (VIDEO_ID.test(text)) {
    return text;
  }
  const url = parseWebUrl(text);
  if (!url) {
    return null;
  }
  const candidate = idFromUrl(url);
  return candidate && VIDEO_ID.test(candidate) ? candidate : null;
}

function parseWebUrl(text: string): URL | null {
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

function idFromUrl(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  const path = url.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be') {
    return path[0] ?? null;
  }
  if (!YOUTUBE_HOSTS.includes(host)) {
    return null;
  }
  if (path.length === 2 && PATHS_WITH_ID.includes(path[0])) {
    return path[1];
  }
  if (path.length === 1 && path[0] === 'watch') {
    return url.searchParams.get('v');
  }
  return null;
}
