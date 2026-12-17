/** Una línea de la transcripción convertida en borrador de clip. */
export type TranscriptLine = {
  startSeconds: number;
  /** Marca de tiempo de la línea siguiente; la última línea no la tiene. */
  endSeconds?: number;
  /** Fin escrito a mano con un rango ("0:22-0:25.5 texto"); el campo "Lines" del formulario. */
  exactEndSeconds?: number;
  text: string;
};

// "0:05", "12:34", "1:02:03", y opcionalmente con décimas ("00:12.5").
const TIME = String.raw`(?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d+)?`;
// Una marca de tiempo, o un rango "inicio-fin", y el texto si va en la misma línea.
const TIMESTAMP = new RegExp(String.raw`^(${TIME})(?:\s*[-–]\s*(${TIME}))?(?:\s+(.*))?$`);
// YouTube copia a veces la duración en palabras debajo de la marca ("5 seconds", "1 minute, 2 seconds").
const SPOKEN_TIME = /^\d+ (hours?|minutes?|seconds?)(,? \d+ (hours?|minutes?|seconds?))*$/i;

/**
 * Convierte el texto pegado del panel "Mostrar transcripción" de YouTube (o de una transcripción
 * oficial) en líneas con inicio, fin y frase. Acepta la marca de tiempo sola en su línea, con el
 * texto debajo, o la marca y el texto en la misma línea. Las líneas de texto sin marca se unen a
 * la frase anterior.
 */
export function parseTranscript(pasted: string): TranscriptLine[] {
  const entries: { startSeconds: number; exactEndSeconds?: number; words: string[] }[] = [];

  for (const rawLine of pasted.split(/\r?\n/)) {
    const line = rawLine.trim();
    const timestamp = TIMESTAMP.exec(line);
    if (timestamp) {
      const [, start, end, text] = timestamp;
      entries.push({
        startSeconds: toSeconds(start),
        exactEndSeconds: end === undefined ? undefined : toSeconds(end),
        words: text ? [text] : [],
      });
    } else if (line !== '' && !SPOKEN_TIME.test(line) && entries.length > 0) {
      entries[entries.length - 1].words.push(line);
    }
  }

  return entries
    .map((entry, index) => ({
      startSeconds: entry.startSeconds,
      endSeconds: entries[index + 1]?.startSeconds,
      exactEndSeconds: entry.exactEndSeconds,
      text: entry.words.join(' ').replace(/\s+/g, ' ').trim(),
    }))
    .filter((line) => line.text !== '');
}

/** "1:02:03.5" → 3723.5 */
function toSeconds(time: string): number {
  return time
    .replace(',', '.')
    .split(':')
    .reduce((total, part) => total * 60 + Number(part), 0);
}

/** Duración máxima de una escena (y de un clip). */
export const MAX_SCENE_SECONDS = 20;

/** Varias líneas seguidas que forman un clip: el vídeo se pausa al final de cada una. */
export type Scene = TranscriptLine & { lines: TranscriptLine[] };

/**
 * Junta líneas seguidas en escenas de hasta 20 s. Una línea que no cabe empieza una escena nueva;
 * una línea que ya dura más de 20 s queda sola (el formulario avisará para ajustarla).
 */
export function groupIntoScenes(lines: TranscriptLine[]): Scene[] {
  const scenes: Scene[] = [];
  for (const line of lines) {
    const scene = scenes.at(-1);
    const lineEnd = line.endSeconds ?? line.startSeconds;
    const fits =
      scene !== undefined &&
      scene.endSeconds === line.startSeconds &&
      lineEnd - scene.startSeconds <= MAX_SCENE_SECONDS;
    if (fits) {
      scene.lines.push(line);
      scene.endSeconds = line.endSeconds;
      scene.text = `${scene.text} ${line.text}`;
    } else {
      scenes.push({ ...line, lines: [line] });
    }
  }
  return scenes;
}

/**
 * Las palabras de la frase, una por casilla (como las separa el servidor) y sin la puntuación de
 * los bordes, que ya está pintada fuera del hueco: "you're" en "you're,".
 */
export function wordsForBoxes(sentence: string): string[] {
  return sentence
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''));
}
