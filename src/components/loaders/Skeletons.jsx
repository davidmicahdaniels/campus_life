import { clsx } from '../../utils/format';
export const Skeleton = ({ className }) => <div className={clsx('skeleton', className)} />;
export const CardSkeleton = () => (
  <div className="overflow-hidden rounded-2xl border border-line bg-surface">
    <Skeleton className="h-40 rounded-none" />
    <div className="space-y-2.5 p-4"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /><Skeleton className="h-3 w-full" /></div>
  </div>
);
export const GridSkeleton = ({ n = 8, className = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' }) => <div className={className}>{Array.from({ length: n }, (_, i) => <CardSkeleton key={i} />)}</div>;
export const RowSkeleton = ({ n = 5 }) => <div className="space-y-3">{Array.from({ length: n }, (_, i) => <div key={i} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4"><Skeleton className="h-10 w-10 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-1/3" /><Skeleton className="h-3 w-2/3" /></div></div>)}</div>;
export const PageSkeleton = () => <div className="space-y-4"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-4 w-1/2" /><GridSkeleton n={4} /></div>;
export function Spinner({ className }) { return <div className={clsx('h-6 w-6 animate-spin rounded-full border-2 border-line border-t-brand', className)} role="status" aria-label="Loading" />; }
export const FullScreenLoader = () => <div className="flex min-h-screen items-center justify-center bg-bg"><div className="flex flex-col items-center gap-3"><div className="h-12 w-12 animate-pulse rounded-2xl bg-gradient-to-br from-brand to-accent" /><Spinner /></div></div>;
