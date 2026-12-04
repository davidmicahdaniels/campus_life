import { clsx } from '../../utils/format';

/** Campus Life wordmark: solid brand monogram + set-in-type name. */
export default function Logo({ className, compact, light, sub }) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <span className={clsx('flex h-9 w-9 items-center justify-center rounded-md text-[15px] font-bold leading-none tracking-tight', light ? 'bg-white text-[#08679f]' : 'bg-brand text-brand-fg')} aria-hidden="true">CL</span>
      {!compact && <span className="leading-tight"><span className={clsx('block text-base font-bold', light ? 'text-white' : 'text-fg')}>Campus Life</span>{sub && <span className={clsx('block text-xs font-medium', light ? 'text-white/70' : 'text-subtle')}>{sub}</span>}</span>}
    </span>
  );
}
