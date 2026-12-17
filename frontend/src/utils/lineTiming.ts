import type { ClipLine } from '../types/clip';

/**
 * Margen al final de una parte que no tiene fin propio. Esos tiempos vienen de los subtítulos,
 * redondeados hacia abajo al segundo y marcando cuándo empieza la frase siguiente (no cuándo acaba
 * la última palabra): sin margen, el final se corta. A cambio, a veces se oye el principio de la
 * parte siguiente. Una parte con el fin ajustado a mano por el ADMIN se corta justo ahí.
 *
 * El inicio no lleva margen: como el segundo está redondeado hacia abajo, la frase de verdad
 * empieza en ese segundo o un poco después, nunca antes. Adelantarlo solo haría oír el final de la
 * parte anterior.
 */
export const LINE_TAIL_SECONDS = 1.5;

/** Trozo del vídeo que suena para una parte: su inicio y su fin (con margen si no es exacto). */
export function segmentOf(line: ClipLine) {
  return {
    start: line.startSeconds,
    end: line.exactEnd ? line.endSeconds : line.endSeconds + LINE_TAIL_SECONDS,
  };
}
