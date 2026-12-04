import { useState } from 'react';
import { clsx } from '../../utils/format';

const W = 600, H = 220, P = { l: 30, r: 10, t: 12, b: 26 };

/** Responsive SVG area/line chart. series: [{ name, color, data:[{date,count}] }] */
export function LineChart({ series, className }) {
  const [hover, setHover] = useState(null);
  const n = series[0]?.data.length || 0;
  const max = Math.max(1, ...series.flatMap((s) => s.data.map((d) => d.count)));
  const top = Math.ceil(max / 2) * 2 || 2;
  const x = (i) => P.l + (i * (W - P.l - P.r)) / Math.max(1, n - 1);
  const y = (v) => H - P.b - (v / top) * (H - P.t - P.b);
  const path = (data) => data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.count).toFixed(1)}`).join(' ');
  return (
    <div className={clsx('relative', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Activity chart" onMouseLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((t) => <g key={t}><line x1={P.l} x2={W - P.r} y1={y(top * t)} y2={y(top * t)} stroke="var(--line)" strokeDasharray="3 4" /><text x={P.l - 6} y={y(top * t) + 4} textAnchor="end" fontSize="10" fill="var(--fg-subtle)">{Math.round(top * t)}</text></g>)}
        {series[0]?.data.map((d, i) => (i % Math.ceil(n / 7) === 0 || i === n - 1) && <text key={d.date} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--fg-subtle)">{d.date.slice(5)}</text>)}
        {series.map((s) => (
          <g key={s.name}>
            <path d={`${path(s.data)} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={s.color} opacity=".08" />
            <path d={path(s.data)} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {s.data.map((d, i) => hover === i && <circle key={i} cx={x(i)} cy={y(d.count)} r="4.5" fill={s.color} stroke="var(--surface)" strokeWidth="2" />)}
          </g>
        ))}
        {Array.from({ length: n }, (_, i) => <rect key={i} x={x(i) - (W - P.l - P.r) / n / 2} y={P.t} width={(W - P.l - P.r) / n} height={H - P.t - P.b} fill="transparent" onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />)}
      </svg>
      {hover !== null && <div className="pointer-events-none absolute right-2 top-0 rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-pop"><p className="mb-1 font-semibold">{series[0].data[hover].date}</p>{series.map((s) => <p key={s.name} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.name}: <b>{s.data[hover].count}</b></p>)}</div>}
      <div className="mt-2 flex flex-wrap justify-center gap-4 text-xs text-muted">{series.map((s) => <span key={s.name} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.name}</span>)}</div>
    </div>
  );
}

export function BarList({ items, color = 'var(--brand)' }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <ul className="space-y-3">{items.map((i) => (
      <li key={i.label}><div className="mb-1 flex justify-between text-sm"><span className="font-medium">{i.label}</span><span className="text-muted">{i.count}</span></div><div className="h-2.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={i.count} aria-valuemax={max}><div className="h-full rounded-full transition-all" style={{ width: `${(i.count / max) * 100}%`, background: color }} /></div></li>))}</ul>
  );
}
