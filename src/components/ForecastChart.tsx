import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatWeekday } from '../lib/date';
import { useI18n } from '../i18n';

interface NeedChartProps {
  data: Array<{ date: string; need: number; projectedEndStock: number }>;
  unit: string;
}

export function ForecastNeedChart({ data, unit }: NeedChartProps) {
  const { lang, t } = useI18n();
  const formatted = data.map((d) => ({
    ...d,
    day: formatWeekday(d.date, lang).slice(0, 3),
  }));

  return (
    <div className="bakery-card">
      <h3 className="mb-3 text-sm font-bold text-bakery-text">
        {t('forecast.chartTitle', { unit })}
      </h3>
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={formatted} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8D7BC" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#6E5641' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: '#6E5641' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: '1px solid #E8D7BC',
                backgroundColor: '#FFF8EC',
                fontSize: 12,
              }}
              formatter={(value: number) => [`${value} ${unit}`, t('forecast.colNeed')]}
            />
            <Bar dataKey="need" fill="#B7791F" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface BacktestChartProps {
  data: Array<{ date: string; actual: number; forecast: number }>;
  title: string;
}

export function ForecastVsActualChart({ data, title }: BacktestChartProps) {
  const formatted = data.map((d) => ({
    ...d,
    short: d.date.slice(5),
  }));

  return (
    <div className="bakery-card">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-bold text-bakery-text">{title}</h3>
        <div className="flex items-center gap-3 text-xs text-bakery-muted">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-golden" /> Actual
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-bakery-accent" /> Forecast
          </span>
        </div>
      </div>
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={formatted} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8D7BC" vertical={false} />
            <XAxis dataKey="short" tick={{ fontSize: 10, fill: '#6E5641' }} interval={2} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#6E5641' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: '1px solid #E8D7BC',
                backgroundColor: '#FFF8EC',
                fontSize: 12,
              }}
            />
            <Line type="monotone" dataKey="actual" stroke="#B7791F" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="forecast" stroke="#F6993F" strokeWidth={2} strokeDasharray="4 4" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
