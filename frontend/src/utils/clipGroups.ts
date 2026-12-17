import type { Clip } from '../types/clip';

/**
 * Las escenas de un mismo vídeo de YouTube ("At the café"). Una escena de voz no tiene vídeo
 * (`videoId` null) y va sola en su grupo.
 */
export type VideoGroup = {
  videoId: string | null;
  title: string;
  collectionName: string;
  scenes: { clip: Clip; number: number }[];
};

const SCENE = /\s*·\s*scene\s+(\d+)$/i;

/**
 * Agrupa los clips por vídeo, en el orden en que llegan. El título del grupo es el del clip sin el
 * " · scene N" final, y cada escena se numera con ese N (o por su posición si no lo tiene).
 */
export function groupByVideo(clips: Clip[]): VideoGroup[] {
  const groups = new Map<string, VideoGroup>();
  for (const clip of clips) {
    const key = clip.youtubeVideoId ?? `voice-${clip.id}`;
    const group = groups.get(key) ?? {
      videoId: clip.youtubeVideoId,
      title: clip.title?.replace(SCENE, '') || clip.collectionName,
      collectionName: clip.collectionName,
      scenes: [],
    };
    const number = Number(clip.title?.match(SCENE)?.[1] ?? group.scenes.length + 1);
    group.scenes.push({ clip, number });
    groups.set(key, group);
  }
  return [...groups.values()];
}
