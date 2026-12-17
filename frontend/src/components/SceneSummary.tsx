import type { ClipLine, TokenStatus } from '../types/clip';
import { STYLES } from './DiffView';

type Props = {
  lines: ClipLine[];
  /** La frase de la escena entera (las partes unidas con espacios). */
  transcript: string;
  /** Estado de cada casilla, en orden. */
  boxes: TokenStatus[];
  /** Lo que se escribió en cada casilla, en orden. */
  typed: string[];
  /** Partes vistas con "Show answer": se dice al lado, para que el gris no parezca un fallo. */
  revealed?: boolean[];
};

/**
 * Resumen al terminar la escena: cada parte con su frase, cada palabra del color de su casilla y,
 * si estaba mal, lo que se escribió al lado. Sirve también para ver las partes que se saltaron.
 */
export default function SceneSummary({ lines, transcript, boxes, typed, revealed }: Props) {
  // Los huecos salen de partir cada parte por espacios: partiendo la frase entera igual, la palabra
  // N es la de la casilla N.
  const words = transcript.trim().split(/\s+/);
  // Primera casilla de cada parte: la suma de los huecos de las anteriores.
  const starts = lines.map((_line, index) =>
    lines.slice(0, index).reduce((total, previous) => total + previous.blanks.length, 0),
  );

  return (
    <ol className="flex flex-col gap-3" aria-label="Scene summary">
      {lines.map((line, lineIndex) => {
        const first = starts[lineIndex];
        const next = first + line.blanks.length;
        return (
          <li key={lineIndex}>
            <p className="text-xs font-semibold text-slate-500">
              Part {lineIndex + 1}
              {revealed?.[lineIndex] && (
                <span className="font-normal"> · you saw the answer, the grey words are new</span>
              )}
            </p>
            <p className="flex flex-wrap gap-x-2 gap-y-1 text-lg leading-relaxed">
              {words.slice(first, next).map((word, offset) => {
                const box = first + offset;
                const style = STYLES[boxes[box] ?? 'CORRECT'];
                const wrong = boxes[box] === 'WRONG' || boxes[box] === 'MISSPELLED';
                return (
                  <span key={box} className="whitespace-nowrap">
                    {/* Una palabra que no se escribió va en gris, sin tachar: es la buena. */}
                    <span
                      className={`font-medium ${style.color} ${boxes[box] === 'MISSING' ? '' : style.decoration}`}
                    >
                      {word}
                    </span>
                    {boxes[box] !== 'CORRECT' && (
                      <sup className={style.color} aria-hidden="true">
                        {style.icon}
                      </sup>
                    )}
                    <span className="sr-only"> ({style.label})</span>
                    {wrong && typed[box] && (
                      <span className="text-sm text-slate-500">
                        {' '}
                        <span className="sr-only">you wrote</span>
                        <s>{typed[box]}</s>
                      </span>
                    )}
                  </span>
                );
              })}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
