import { Link } from 'react-router-dom';
import { AlertTriangle, Inbox, RefreshCw, SearchX } from 'lucide-react';
import Button from './Button';
import { clsx } from '../../utils/format';

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', message, action, className, compact }) {
  return (
    <div className={clsx('flex flex-col items-center justify-center border-y border-line px-6 text-center', compact ? 'py-8' : 'py-14', className)}>
      <Icon size={28} strokeWidth={1.5} className="mb-3 text-subtle" />
      <h3 className="text-base font-semibold">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export const NoResults = (p) => <EmptyState icon={SearchX} title="No results found" message="Try adjusting your search or filters." {...p} />;

export function ErrorState({ error, onRetry, className }) {
  return (
    <div className={clsx('flex flex-col items-center rounded-lg border border-bad/30 bg-bad-soft px-6 py-10 text-center', className)} role="alert">
      <AlertTriangle className="mb-2 text-bad" size={28} />
      <h3 className="font-semibold text-bad">Something went wrong</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{error?.message || 'We could not load this content.'}</p>
      {onRetry && <Button variant="secondary" size="sm" icon={RefreshCw} onClick={onRetry} className="mt-4">Try again</Button>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, back, children }) {
  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back}
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted sm:text-base">{subtitle}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Separate stat boxes with an even gap between them. */
export const StatStrip = ({ children, className }) => <div className={clsx('grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr lg:gap-4 max-lg:[&>*:last-child:nth-child(odd)]:col-span-2 sm:max-lg:[&>*:last-child:nth-child(odd)]:col-span-1', className)}>{children}</div>;

export function Stat({ label, value, hint, to, tone }) {
  const colour = { bad: 'text-bad', warn: 'text-warn', ok: 'text-ok' }[tone] || 'text-fg';
  const body = (
    <div className="px-4 py-4">
      <p className="truncate text-sm text-muted">{label}</p>
      <p className={clsx('mt-1 text-3xl font-bold leading-tight', colour)}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-subtle">{hint}</p>}
    </div>
  );
  return to ? <Link to={to} className="block rounded-lg border border-line bg-surface transition-colors hover:border-brand">{body}</Link> : <div className="rounded-lg border border-line bg-surface">{body}</div>;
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
      <div className="min-w-0"><p className="text-xs font-medium text-subtle">{label}</p><div className="text-sm font-medium">{children || '-'}</div></div>
    </div>
  );
}
