import { AlertTriangle, Inbox, RefreshCw, SearchX } from 'lucide-react';
import Button from './Button';
import { clsx } from '../../utils/format';

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', message, action, className, compact }) {
  return (
    <div className={clsx('flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 text-center', compact ? 'py-8' : 'py-14', className)}>
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Icon size={24} /></span>
      <h3 className="text-base font-semibold">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export const NoResults = (p) => <EmptyState icon={SearchX} title="No results found" message="Try adjusting your search or filters." {...p} />;

export function ErrorState({ error, onRetry, className }) {
  return (
    <div className={clsx('flex flex-col items-center rounded-2xl border border-bad/30 bg-bad-soft px-6 py-10 text-center', className)} role="alert">
      <AlertTriangle className="mb-2 text-bad" size={28} />
      <h3 className="font-semibold text-bad">Something went wrong</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{error?.message || 'We could not load this content.'}</p>
      {onRetry && <Button variant="secondary" size="sm" icon={RefreshCw} onClick={onRetry} className="mt-4">Try again</Button>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, back, children }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back}
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted sm:text-base">{subtitle}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, icon: Icon, tone = 'brand', hint, to }) {
  const T = { brand: 'bg-brand-soft text-brand', ok: 'bg-ok-soft text-ok', warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad', info: 'bg-info-soft text-info', accent: 'bg-accent-soft text-accent' };
  const body = (
    <div className="flex items-center gap-4 p-4">
      {Icon && <span className={clsx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', T[tone])}><Icon size={22} /></span>}
      <div className="min-w-0"><p className="text-2xl font-bold leading-none">{value}</p><p className="mt-1 truncate text-xs font-medium text-muted">{label}</p>{hint && <p className="text-[11px] text-subtle">{hint}</p>}</div>
    </div>
  );
  return to ? <a href={to} className="block rounded-2xl border border-line bg-surface shadow-card transition hover:border-brand/40">{body}</a> : <div className="rounded-2xl border border-line bg-surface shadow-card">{body}</div>;
}

export function Section({ title, action, children, className }) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-bold">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

export function KV({ label, children, icon: Icon }) {
  return (
    <div className="flex items-start gap-3 py-2">
      {Icon && <Icon size={18} className="mt-0.5 shrink-0 text-subtle" />}
      <div className="min-w-0"><p className="text-xs font-medium uppercase tracking-wide text-subtle">{label}</p><div className="text-sm font-medium">{children || '—'}</div></div>
    </div>
  );
}
