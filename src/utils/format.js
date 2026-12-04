import { CURRENCY } from '../constants/config';

export const money = (n) => (n === null || n === undefined || n === '' ? '—' : `${CURRENCY.symbol}${Number(n).toLocaleString(CURRENCY.locale)}`);
export const number = (n) => Number(n || 0).toLocaleString();

const d = (v) => (v instanceof Date ? v : new Date(v));
export const fmtDate = (v, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => (v ? d(v).toLocaleDateString(undefined, opts) : '—');
export const fmtTime = (v) => (v ? d(v).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '');
export const fmtDateTime = (v) => (v ? `${fmtDate(v, { weekday: 'short', day: 'numeric', month: 'short' })} · ${fmtTime(v)}` : '—');

export function timeAgo(v) {
  if (!v) return '';
  const s = Math.round((Date.now() - d(v).getTime()) / 1000);
  if (s < 45) return 'just now';
  const units = [[60, 'm', 60], [3600, 'h', 24], [86400, 'd', 7], [604800, 'w', 5]];
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  if (s < 604800) return `${Math.round(s / 86400)}d ago`;
  void units;
  return fmtDate(v, { day: 'numeric', month: 'short' });
}

export function daysUntil(v) {
  if (!v) return null;
  return Math.ceil((d(v).getTime() - Date.now()) / 86400000);
}

export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
export const clsx = (...a) => a.filter(Boolean).join(' ');
export const truncate = (s = '', n = 120) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
export const toInputDateTime = (v) => {
  if (!v) return '';
  const x = d(v);
  const p = (n) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`;
};
export const toInputDate = (v) => (v ? toInputDateTime(v).slice(0, 10) : '');
export const fromInputDateTime = (v) => (v ? new Date(v).toISOString() : null);

/** Haversine distance in km. */
export function distanceKm(a, b) {
  if (!a || !b) return null;
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]), dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const fmtDistance = (km) => (km == null ? '' : km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`);

export function downloadCsv(filename, rows) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => esc(r[k])).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

const hash = (s = '') => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const PALETTE = [['#6366f1', '#a855f7'], ['#f97316', '#ec4899'], ['#0ea5e9', '#6366f1'], ['#10b981', '#0ea5e9'], ['#f59e0b', '#ef4444'], ['#14b8a6', '#84cc16'], ['#8b5cf6', '#ec4899']];
export const gradientFor = (seed) => {
  const [a, b] = PALETTE[hash(seed) % PALETTE.length];
  return `linear-gradient(135deg, ${a}, ${b})`;
};
