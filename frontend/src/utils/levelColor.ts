/**
 * El color de la etiqueta de un nivel, el mismo en escenas y exámenes: verde A1-A2, ámbar B1,
 * azul B2 y violeta C1 o los que abarcan varios ("A1–C"). Un rango usa el color de su nivel más bajo.
 */
export function levelColor(level: string): string {
  if (level.length > 2 && !level.includes('–'))
    return 'bg-violet-50 text-violet-800 ring-violet-200';
  if (level === 'A1–C') return 'bg-violet-50 text-violet-800 ring-violet-200';
  const lowest = level.slice(0, 2);
  if (lowest === 'A1' || lowest === 'A2') return 'bg-emerald-50 text-emerald-800 ring-emerald-200';
  if (lowest === 'B1') return 'bg-amber-50 text-amber-800 ring-amber-200';
  if (lowest === 'B2') return 'bg-blue-50 text-blue-800 ring-blue-100';
  return 'bg-violet-50 text-violet-800 ring-violet-200';
}
