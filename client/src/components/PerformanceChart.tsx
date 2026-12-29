import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TimelinePoint } from '../types';

export function PerformanceChart({ data, height = 240 }: { data: TimelinePoint[]; height?: number }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-slate-300 text-sm text-slate-400 dark:border-navy-700">
        No timeline data recorded yet.
      </div>
    );
  }

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
          <XAxis
            dataKey="second"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickFormatter={(v) => `${v}s`}
          />
          <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} />
          <YAxis yAxisId="right" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: '#fb7185' }} />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0b1533',
              borderColor: '#2d4b8c',
              borderRadius: '12px',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
          <Bar yAxisId="right" dataKey="errors" name="Errors" fill="#fb7185" barSize={6} radius={[3, 3, 0, 0]} />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="raw"
            name="Gross WPM"
            stroke="#94a3b8"
            strokeDasharray="4 4"
            strokeWidth={2}
            dot={false}
          />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="wpm"
            name="Net WPM"
            stroke="#8b5cf6"
            strokeWidth={3}
            dot={{ r: 3, fill: '#a78bfa' }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
