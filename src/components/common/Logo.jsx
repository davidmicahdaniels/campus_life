import { clsx } from '../../utils/format';

const BLUE = '#08679f';

/**
 * Campus Life mark: an open "C" (the campus) around a solid dot (the student at its centre).
 * Fixed brand blue in both themes; `inverted` flips it to a white tile for use on the blue panel.
 */
export function LogoMark({ size = 36, inverted, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={clsx('shrink-0', className)} role="img" aria-label="Campus Life">
      <rect width="48" height="48" rx="11" fill={inverted ? '#fff' : BLUE} />
      <path d="M33 14.5A12.5 12.5 0 1 0 33 33.5" fill="none" stroke={inverted ? BLUE : '#fff'} strokeWidth="6" strokeLinecap="round" />
      <circle cx="24" cy="24" r="3.6" fill={inverted ? BLUE : '#fff'} />
    </svg>
  );
}

/** Mark + wordmark. `light` is for use on the brand-blue or dark admin panels. */
export default function Logo({ className, compact, light, sub }) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <LogoMark inverted={light} />
      {!compact && (
        <span className="whitespace-nowrap leading-tight">
          <span className={clsx('block text-[17px] font-bold', light ? 'text-white' : 'text-fg')}>Campus Life</span>
          {sub && <span className={clsx('block text-xs font-medium', light ? 'text-white/70' : 'text-subtle')}>{sub}</span>}
        </span>
      )}
    </span>
  );
}
