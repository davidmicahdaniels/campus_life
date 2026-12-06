import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useApi, useDebounce } from '../../hooks/useApi';
import { useEffect } from 'react';
import { SearchInput, Select, Input } from '../forms/Fields';
import Pagination from './Pagination';
import { EmptyState, ErrorState, NoResults } from './Feedback';
import { GridSkeleton, RowSkeleton } from '../loaders/Skeletons';
import Button from './Button';
import { clsx } from '../../utils/format';

/** Search + filter row. `filters`: [{ name, label, options? , type? ('select'|'number'|'date'), placeholder }] */
export function FilterBar({ params, setParams, filters = [], searchPlaceholder, search = true, extra, className }) {
  const [text, setText] = useState(params.q || '');
  const debounced = useDebounce(text, 350);
  const [open, setOpen] = useState(false);
  useEffect(() => { if ((params.q || '') !== debounced) setParams({ q: debounced }); /* eslint-disable-next-line */ }, [debounced]);
  useEffect(() => { if (!params.q && text && !debounced) setText(''); /* eslint-disable-next-line */ }, [params.q]);
  const active = filters.filter((f) => params[f.name] && params[f.name] !== f.default).length;
  const body = filters.map((f) => (f.type === 'number' || f.type === 'date'
    ? <Input key={f.name} aria-label={f.label} type={f.type} placeholder={f.label} min={0} value={params[f.name] || ''} onChange={(e) => setParams({ [f.name]: e.target.value })} className="h-10" />
    : <Select key={f.name} aria-label={f.label} className="h-10" value={params[f.name] ?? f.default ?? ''} onChange={(e) => setParams({ [f.name]: e.target.value })} options={f.options} placeholder={f.noAll ? undefined : f.placeholder || `All ${f.label.toLowerCase()}`} />));
  return (
    <div className={clsx('mb-5 space-y-3', className)}>
      <div className="flex flex-wrap gap-2">
        {search && <SearchInput className="min-w-[12rem] flex-1" value={text} onChange={setText} placeholder={searchPlaceholder} />}
        {filters.length > 0 && <Button variant="secondary" className="relative sm:hidden" icon={SlidersHorizontal} onClick={() => setOpen((o) => !o)} aria-expanded={open}>Filters{active > 0 && <span className="ml-0.5 rounded bg-brand px-1.5 text-xs text-brand-fg">{active}</span>}</Button>}
        {extra}
      </div>
      {filters.length > 0 && (
        <div className={clsx('grid-cols-2 gap-2 sm:grid sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5', open ? 'grid' : 'hidden')}>
          {body}
          {(active > 0 || params.q) && <Button variant="ghost" size="md" icon={X} onClick={() => { setText(''); setParams({ ...Object.fromEntries(filters.map((f) => [f.name, ''])), q: '' }); }}>Clear</Button>}
        </div>
      )}
    </div>
  );
}

/**
 * Generic paginated collection: fetches `fetcher({...params, page, limit})`, shows skeleton/error/empty states
 * and renders items in a responsive grid or a list. `renderBody` can replace the default layout (e.g. map view).
 */
export default function ResourceList({
  fetcher, params, setParams, renderItem, deps = [], layout = 'grid', gridClass = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', limit = 12,
  empty, skeleton, renderBody, onLoaded, refreshKey, paginate = true, hasFilters,
}) {
  const query = { ...params, page: params.page || 1, limit };
  const { data, meta, loading, error, reload } = useApi(() => fetcher(query), [JSON.stringify(query), refreshKey, ...deps]);
  useEffect(() => { onLoaded?.({ data, meta, reload }); /* eslint-disable-next-line */ }, [data, meta]);
  const items = data || [];
  const filtered = hasFilters ?? Boolean(params.q || Object.keys(params).some((k) => !['page', 'q', 'sort'].includes(k) && params[k]));

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return skeleton || (layout === 'list' ? <RowSkeleton n={5} /> : <GridSkeleton n={8} className={gridClass} />);
  if (!items.length) return filtered ? <NoResults /> : (empty ? <EmptyState {...empty} /> : <EmptyState />);
  return (
    <div className={clsx(loading && 'opacity-60 transition-opacity')} aria-busy={loading}>
      {renderBody ? renderBody({ items, meta, reload }) : <div className={layout === 'list' ? '' : gridClass}>{items.map((it) => renderItem(it, { reload }))}</div>}
      {paginate && <Pagination meta={meta} onPage={(p) => { setParams({ page: p }, { resetPage: false }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="mt-6" />}
    </div>
  );
}
