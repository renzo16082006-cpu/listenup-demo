import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ExamTrend } from '../utils/examTrends';

type Props = { trends: ExamTrend[]; names: Record<string, string> };

const day = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/**
 * Una gráfica pequeña por prueba, con una sola línea (el color no tiene que distinguir nada): el %
 * de cada intento, para ver si sube. Los números exactos están en la lista de debajo.
 */
export default function ExamTrends({ trends, names }: Props) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {trends.map((trend) => {
        const name = names[trend.examId] ?? trend.examId;
        const last = trend.points.at(-1)!;
        const change = last.percent - trend.points[0].percent;
        return (
          <li
            key={trend.key}
            className="flex flex-col gap-1 rounded-xl bg-surface p-3 ring-1 ring-slate-200"
          >
            <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
              <span className="font-medium">
                {name} · <span className="capitalize">{trend.paperId}</span>
              </span>
              <span className="text-slate-600 tabular-nums">
                {last.percent} %
                {change !== 0 &&
                  ` (${change > 0 ? '+' : '−'}${Math.abs(change)} since your first try)`}
              </span>
            </p>
            <div
              className="h-28"
              role="img"
              aria-label={`${name} ${trend.paperId}: ${trend.points.map((point) => `${point.percent} %`).join(', ')}`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={trend.points.map((point, index) => ({ ...point, attempt: index + 1 }))}
                  margin={{ top: 8, right: 8, bottom: 0, left: -24 }}
                >
                  <XAxis
                    // El número de intento (varios el mismo día repetirían la fecha); la fecha va en
                    // el recuadro al pasar por encima.
                    dataKey="attempt"
                    tickFormatter={(attempt) => `Try ${attempt}`}
                    tick={{ fontSize: 11, fill: 'var(--color-slate-500)' }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 50, 100]}
                    tick={{ fontSize: 11, fill: 'var(--color-slate-500)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ stroke: 'var(--color-slate-300)' }}
                    labelFormatter={(_attempt, payload) =>
                      payload[0] ? day(String(payload[0].payload.date)) : ''
                    }
                    formatter={(_value, _name, entry) => [
                      `${entry.payload.correct} / ${entry.payload.total} (${entry.payload.percent} %)`,
                      'Score',
                    ]}
                    contentStyle={{
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-slate-200)',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="percent"
                    stroke="var(--color-blue-600)"
                    strokeWidth={2}
                    dot={{
                      r: 4,
                      fill: 'var(--color-blue-600)',
                      stroke: 'var(--color-surface)',
                      strokeWidth: 2,
                    }}
                    activeDot={{ r: 5 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
