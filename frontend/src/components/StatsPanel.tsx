import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Stats } from '../types/user';

/** "2026-11-09" → "Nov 9". Se lee como fecha local para que no se mueva un día por la zona. */
function weekLabel(weekStart: string): string {
  const [year, month, day] = weekStart.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en', {
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Gráfico de XP por semana y palabras más falladas (parte de la página Progress). Va aparte
 * porque Recharts pesa mucho y solo se descarga al abrir esa página.
 */
export default function StatsPanel({ stats }: { stats: Stats }) {
  const { mostMissedWords, weeks } = stats;
  const chartData = weeks.map((week) => ({ week: weekLabel(week.weekStart), XP: week.xp }));
  const mostMisses = Math.max(1, ...mostMissedWords.map(({ count }) => count));

  return (
    <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
      <section className="flex flex-col gap-3">
        <h2 className="text-center text-xl">XP per week</h2>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} accessibilityLayer margin={{ left: -16 }}>
              <XAxis
                dataKey="week"
                tick={{ fontSize: 12, fill: 'var(--color-slate-500)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 12, fill: 'var(--color-slate-500)' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'var(--color-slate-100)' }}
                contentStyle={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-slate-200)',
                  borderRadius: 8,
                }}
              />
              <Bar dataKey="XP" radius={[3, 3, 0, 0]}>
                {/* La semana actual (la última) en azul; las anteriores, más suaves. */}
                {chartData.map((week, index) => (
                  <Cell
                    key={week.week}
                    fill={
                      index === chartData.length - 1
                        ? 'var(--color-blue-600)'
                        : 'var(--color-slate-300)'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-center text-xl">Words you miss most</h2>
        {mostMissedWords.length === 0 ? (
          <p className="text-slate-600">No missed words yet. Keep practicing!</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {mostMissedWords.map(({ word, count }) => (
              <li key={word} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm">
                <span className="truncate font-medium">{word}</span>
                <span className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <span
                    className="block h-full rounded-full bg-red-400"
                    style={{ width: `${(count / mostMisses) * 100}%` }}
                  />
                </span>
                <span className="text-right text-slate-600 tabular-nums">×{count}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
