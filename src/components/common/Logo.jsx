import { GraduationCap } from 'lucide-react';
import { clsx } from '../../utils/format';
export default function Logo({ className, compact, light, sub }) {
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-orange-500 text-white shadow-md"><GraduationCap size={21} /></span>
      {!compact && <span className="leading-tight"><span className={clsx('block text-[17px] font-extrabold tracking-tight', light ? 'text-white' : 'text-fg')}>Campus Life</span>{sub && <span className="block text-[10px] font-semibold uppercase tracking-[.14em] text-accent">{sub}</span>}</span>}
    </span>
  );
}
