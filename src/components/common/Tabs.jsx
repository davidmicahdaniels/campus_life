import { clsx } from '../../utils/format';
export default function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={clsx('no-scrollbar -mx-1 flex gap-1 overflow-x-auto border-b border-line px-1', className)} role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={clsx('relative flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-semibold transition', value === t.value ? 'text-brand' : 'text-muted hover:text-fg')}>
          {t.icon && <t.icon size={16} />}{t.label}{t.count != null && <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[11px]">{t.count}</span>}
          {value === t.value && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand" />}
        </button>
      ))}
    </div>
  );
}
export function Segmented({ options, value, onChange, className }) {
  return (
    <div className={clsx('inline-flex rounded-xl border border-line bg-surface-2 p-1', className)} role="group">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} aria-pressed={value === o.value} className={clsx('flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition', value === o.value ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg')}>{o.icon && <o.icon size={15} />}<span className={o.icon ? 'hidden sm:inline' : ''}>{o.label}</span></button>
      ))}
    </div>
  );
}
