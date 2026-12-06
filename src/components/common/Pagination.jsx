import { ChevronLeft, ChevronRight } from 'lucide-react';
import { clsx } from '../../utils/format';

export default function Pagination({ meta, onPage, className }) {
  if (!meta || meta.totalPages <= 1) return meta?.total ? <p className={clsx('text-center text-xs text-subtle', className)}>{meta.total} result{meta.total === 1 ? '' : 's'}</p> : null;
  const { page, totalPages, total, limit } = meta;
  const pages = [];
  for (let i = 1; i <= totalPages; i += 1) if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i); else if (pages[pages.length - 1] !== '…') pages.push('…');
  const btn = 'flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-medium transition disabled:opacity-40';
  return (
    <nav aria-label="Pagination" className={clsx('flex flex-col items-center justify-between gap-3 sm:flex-row', className)}>
      <p className="text-xs text-subtle">Showing {(page - 1) * limit + 1}-{Math.min(page * limit, total)} of {total}</p>
      <div className="flex items-center gap-1">
        <button className={clsx(btn, 'hover:bg-surface-2')} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
        {pages.map((p, i) => (p === '…' ? <span key={`e${i}`} className="px-1 text-subtle">…</span> : <button key={p} onClick={() => onPage(p)} aria-current={p === page ? 'page' : undefined} className={clsx(btn, p === page ? 'bg-brand text-brand-fg' : 'hover:bg-surface-2')}>{p}</button>))}
        <button className={clsx(btn, 'hover:bg-surface-2')} disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
      </div>
    </nav>
  );
}
