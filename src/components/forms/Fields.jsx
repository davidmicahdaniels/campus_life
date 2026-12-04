import { forwardRef, useId, useState } from 'react';
import { Eye, EyeOff, Search, X } from 'lucide-react';
import { clsx } from '../../utils/format';

export function FieldWrap({ label, error, hint, required, children, id, className }) {
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}{required && <span className="ml-0.5 text-bad" aria-hidden>*</span>}</label>}
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-bad" role="alert">{error}</p> : hint && <p className="mt-1.5 text-xs text-subtle">{hint}</p>}
    </div>
  );
}
const base = 'w-full rounded-xl border bg-surface px-3.5 text-sm text-fg placeholder:text-subtle transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:opacity-60';
const ring = (err) => (err ? 'border-bad' : 'border-line');

export const Input = forwardRef(function Input({ label, error, hint, required, className, icon: Icon, type = 'text', wrapClass, ...rest }, ref) {
  const id = useId(); const [show, setShow] = useState(false);
  const pw = type === 'password';
  return (
    <FieldWrap label={label} error={error} hint={hint} required={required} id={id} className={wrapClass}>
      <div className="relative">
        {Icon && <Icon size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />}
        <input ref={ref} id={id} type={pw && show ? 'text' : type} aria-invalid={!!error} className={clsx(base, ring(error), 'h-11', Icon && 'pl-10', pw && 'pr-11', className)} {...rest} />
        {pw && <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-subtle hover:text-fg">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>}
      </div>
    </FieldWrap>
  );
});

export const Textarea = forwardRef(function Textarea({ label, error, hint, required, className, rows = 4, wrapClass, maxLength, value, ...rest }, ref) {
  const id = useId();
  return (
    <FieldWrap label={label} error={error} hint={hint} required={required} id={id} className={wrapClass}>
      <textarea ref={ref} id={id} rows={rows} value={value} maxLength={maxLength} aria-invalid={!!error} className={clsx(base, ring(error), 'resize-y py-2.5', className)} {...rest} />
      {maxLength && <p className="mt-1 text-right text-[11px] text-subtle">{(value || '').length}/{maxLength}</p>}
    </FieldWrap>
  );
});

export const Select = forwardRef(function Select({ label, error, hint, required, className, options = [], placeholder, wrapClass, ...rest }, ref) {
  const id = useId();
  return (
    <FieldWrap label={label} error={error} hint={hint} required={required} id={id} className={wrapClass}>
      <select ref={ref} id={id} aria-invalid={!!error} className={clsx(base, ring(error), 'h-11 appearance-none bg-[length:16px] bg-[right_.9rem_center] bg-no-repeat pr-10', className)}
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%238a92ae' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </FieldWrap>
  );
});

export function Switch({ checked, onChange, label, description, disabled }) {
  return (
    <label className={clsx('flex cursor-pointer items-center justify-between gap-4', disabled && 'cursor-not-allowed opacity-60')}>
      <span className="min-w-0"><span className="block text-sm font-semibold">{label}</span>{description && <span className="block text-xs text-muted">{description}</span>}</span>
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className={clsx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-brand' : 'bg-surface-3')}>
        <span className={clsx('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform', checked && 'translate-x-5')} />
      </button>
    </label>
  );
}

export function Checkbox({ label, error, checked, onChange, ...rest }) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm"><input type="checkbox" checked={!!checked} onChange={(e) => onChange?.(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-line accent-[var(--brand)]" {...rest} /><span>{label}</span></label>
      {error && <p className="mt-1 text-xs font-medium text-bad">{error}</p>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className }) {
  return (
    <div className={clsx('relative', className)}>
      <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={clsx(base, 'h-11 border-line pl-10 pr-9 [&::-webkit-search-cancel-button]:hidden')} />
      {value && <button onClick={() => onChange('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-subtle hover:text-fg"><X size={16} /></button>}
    </div>
  );
}

export function Chip({ active, onClick, children, icon: Icon }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={clsx('inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium transition', active ? 'border-brand bg-brand text-brand-fg' : 'border-line bg-surface text-muted hover:border-brand/50 hover:text-fg')}>
      {Icon && <Icon size={14} />}{children}
    </button>
  );
}
