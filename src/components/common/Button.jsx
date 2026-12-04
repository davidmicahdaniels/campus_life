import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { clsx } from '../../utils/format';

const V = {
  primary: 'bg-brand text-brand-fg hover:bg-brand-hover shadow-sm',
  secondary: 'bg-surface border border-line text-fg hover:bg-surface-2',
  soft: 'bg-brand-soft text-brand hover:brightness-95',
  ghost: 'text-muted hover:bg-surface-2 hover:text-fg',
  danger: 'bg-bad text-white hover:brightness-110',
  dangerSoft: 'bg-bad-soft text-bad hover:brightness-95',
  success: 'bg-ok text-white hover:brightness-110',
};
const S = { xs: 'h-7 px-2.5 text-xs gap-1', sm: 'h-9 px-3 text-sm gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-12 px-6 text-base gap-2' };

export default function Button({ variant = 'primary', size = 'md', loading, icon: Icon, iconRight, to, href, className, children, disabled, type = 'button', ...rest }) {
  const cls = clsx('inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 active:scale-[.98]', V[variant], S[size], className);
  const content = (<>{loading ? <Loader2 size={16} className="animate-spin" /> : Icon && <Icon size={size === 'xs' ? 14 : 17} />}{children}{iconRight}</>);
  if (to && !disabled) return <Link to={to} className={cls} {...rest}>{content}</Link>;
  if (href && !disabled) return <a href={href} target="_blank" rel="noreferrer noopener" className={cls} {...rest}>{content}</a>;
  return <button type={type} disabled={disabled || loading} className={cls} {...rest}>{content}</button>;
}

export function IconButton({ icon: Icon, label, className, size = 18, badge, ...rest }) {
  return (
    <button type="button" aria-label={label} title={label} className={clsx('relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted transition hover:bg-surface-2 hover:text-fg', className)} {...rest}>
      <Icon size={size} />
      {badge > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white ring-2 ring-surface">{badge > 99 ? '99+' : badge}</span>}
    </button>
  );
}
