import { Link } from 'react-router-dom';
import { BadgeCheck } from 'lucide-react';
import { clsx, initials, gradientFor } from '../../utils/format';
import { fileUrl } from '../../services/supabase/storage';
import { labelOf } from '../../constants/enums';

export function Card({ className, children, hover, as: As = 'div', to, ...rest }) {
  const cls = clsx('rounded-2xl border border-line bg-surface shadow-card', hover && 'transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-pop', className);
  if (to) return <Link to={to} className={clsx(cls, 'block')} {...rest}>{children}</Link>;
  return <As className={cls} {...rest}>{children}</As>;
}

const TONES = {
  neutral: 'bg-surface-2 text-muted', brand: 'bg-brand-soft text-brand', ok: 'bg-ok-soft text-ok', warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad', info: 'bg-info-soft text-info', accent: 'bg-accent-soft text-accent',
};
export function Badge({ tone = 'neutral', icon: Icon, children, className }) {
  return <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', TONES[tone], className)}>{Icon && <Icon size={12} />}{children}</span>;
}

const STATUS_TONE = {
  active: 'ok', available: 'ok', published: 'ok', approved: 'ok', verified: 'ok', registered: 'ok', open: 'ok', resolved: 'ok', normal: 'neutral', low: 'neutral',
  pending: 'warn', reviewing: 'warn', draft: 'warn', high: 'warn', unverified: 'neutral', closed: 'neutral', archived: 'neutral', paused: 'neutral', matched: 'info', sold: 'info', rented: 'info', exchanged: 'info', full: 'info', none: 'neutral',
  rejected: 'bad', cancelled: 'bad', suspended: 'bad', banned: 'bad', hidden: 'bad', urgent: 'bad', dismissed: 'neutral',
};
export const StatusBadge = ({ status, children, className }) => <Badge tone={STATUS_TONE[status] || 'neutral'} className={className}>{children || labelOf([], status)}</Badge>;

const SIZES = { xs: 'h-6 w-6 text-[10px]', sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg', xl: 'h-24 w-24 text-3xl' };
export function Avatar({ person, name, path, size = 'md', className }) {
  const n = name || person?.full_name || '?';
  const src = fileUrl(path ?? person?.avatar_path);
  return (
    <span className={clsx('inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-bold text-white', SIZES[size], className)} style={src ? undefined : { background: gradientFor(person?.id || n) }} aria-hidden={!src}>
      {src ? <img src={src} alt={n} className="h-full w-full object-cover" /> : initials(n)}
    </span>
  );
}

export function VerifiedMark({ className }) { return <BadgeCheck size={16} className={clsx('inline text-info', className)} aria-label="Verified" />; }

/** Avatar + name (+ verified tick) for any embedded person object. */
export function PersonChip({ person, sub, size = 'md', link = true, className }) {
  if (!person) return <span className="text-sm text-subtle">Unknown user</span>;
  const inner = (
    <>
      <Avatar person={person} size={size} />
      <span className="min-w-0 text-left">
        <span className="block truncate text-sm font-semibold leading-tight">{person.full_name} {person.is_verified && <VerifiedMark />}</span>
        {(sub ?? person.department) && <span className="block truncate text-xs text-subtle">{sub ?? person.department}</span>}
      </span>
    </>
  );
  const cls = clsx('inline-flex min-w-0 items-center gap-2.5', className);
  return link ? <Link to={`/students/${person.id}`} className={clsx(cls, 'hover:opacity-80')}>{inner}</Link> : <span className={cls}>{inner}</span>;
}
