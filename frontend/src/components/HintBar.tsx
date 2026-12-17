/** Cuántas palabras de ayuda se ven desde el principio, sin penalización. */
export const FREE_HINTS = 2;

/** Palabras de la parte que ayudan a orientarse (las gratis). */
export default function HintBar({ hints }: { hints: string[] }) {
  if (hints.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-slate-600">Hints:</span>
      <ul className="flex flex-wrap gap-2" aria-label="Hints">
        {hints.map((hint, index) => (
          <li
            key={index}
            className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-900"
          >
            {hint}
          </li>
        ))}
      </ul>
    </div>
  );
}
