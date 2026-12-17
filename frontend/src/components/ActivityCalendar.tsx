import type { Stats } from '../types/user';

/** Color de un día según cuántas escenas se practicaron (0, 1, 2-3, 4 o más). */
function shade(attempts: number): string {
  if (attempts === 0) return 'bg-slate-200/70';
  if (attempts === 1) return 'bg-emerald-300';
  if (attempts <= 3) return 'bg-emerald-500';
  return 'bg-emerald-700';
}

/** "2026-11-03" → "Mon, Nov 3" (fecha local, sin moverse un día por la zona horaria). */
function dayLabel(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Calendario de las últimas 16 semanas: una columna por semana (de lunes a domingo) y un cuadrado
 * por día, más oscuro cuanto más se practicó.
 */
export default function ActivityCalendar({ days }: { days: Stats['days'] }) {
  const practiced = days.filter((day) => day.attempts > 0).length;

  return (
    <figure className="flex flex-col gap-2">
      <div
        role="img"
        aria-label={`You practiced on ${practiced} of the last ${days.length} days`}
        className="grid grid-flow-col grid-rows-7 gap-[3px] self-start"
      >
        {days.map((day) => (
          <span
            key={day.date}
            title={`${dayLabel(day.date)}: ${day.attempts} ${day.attempts === 1 ? 'scene' : 'scenes'}`}
            className={`size-3 rounded-[3px] sm:size-3.5 ${shade(day.attempts)}`}
          />
        ))}
      </div>
      <figcaption className="flex items-center gap-1.5 text-xs text-slate-500">
        {practiced} {practiced === 1 ? 'day' : 'days'} practiced in 16 weeks · Less
        {[0, 1, 2, 4].map((attempts) => (
          <span key={attempts} className={`size-2.5 rounded-[2px] ${shade(attempts)}`} />
        ))}
        More
      </figcaption>
    </figure>
  );
}
