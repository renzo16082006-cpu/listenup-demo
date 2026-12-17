import type { CSSProperties, ReactNode } from 'react';

type Props = {
  /** De 0 a 1. */
  value: number;
  /** Lado en píxeles. */
  size: number;
  /** Grosor del trazo. */
  stroke?: number;
  /** Lo que va en el centro (el % o "2/4"); el texto completo lo da `label`. */
  children: ReactNode;
  /** Para los lectores de pantalla: "62 % of the points". */
  label: string;
};

/**
 * Anillo de progreso: un solo color sobre una pista gris, sin leyenda (el centro dice el valor).
 * Lo usan la nota de un examen y el plan del día de la portada.
 */
export default function ScoreRing({ value, size, stroke = 10, children, label }: Props) {
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const share = Math.min(1, Math.max(0, value));
  return (
    <div role="img" aria-label={label} className="relative shrink-0" style={{ width: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-slate-200"
        />
        {share > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${share * length} ${length}`}
            className="animate-ring stroke-blue-600"
            // Se dibuja desde 0 hasta su valor al aparecer.
            style={{ '--ring-from': share * length } as CSSProperties}
          />
        )}
      </svg>
      <div
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center text-center"
      >
        {children}
      </div>
    </div>
  );
}
