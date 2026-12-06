import { forwardRef, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { clsx } from '../../utils/format';

const triggerBase = 'flex w-full items-center justify-between gap-2 rounded-md border bg-surface px-3.5 text-left text-sm text-fg transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-60';
const panelBase = 'absolute left-0 z-50 min-w-full rounded-md border border-line bg-surface';

/** Closes a popup when the pointer lands outside it or Escape is pressed. */
function useDismiss(open, close, ref) {
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) close(); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown, { passive: true });
    document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('touchstart', onDown); document.removeEventListener('keydown', onKey, true); };
  }, [open, close, ref]);
}

/** Opens upward when there is not enough room below the trigger. */
function useFlip(open, ref, needed) {
  const [up, setUp] = useState(false);
  useEffect(() => {
    if (!open || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setUp(window.innerHeight - r.bottom < needed && r.top > window.innerHeight - r.bottom);
  }, [open, ref, needed]);
  return up;
}

/** Drop-in replacement for a native select. onChange receives { target: { name, value } } like the browser's event. */
export const ListboxSelect = forwardRef(function ListboxSelect({ id: idProp, name, value, onChange, options = [], placeholder, disabled, className, error, 'aria-label': ariaLabel, ...rest }, ref) {
  const auto = useId(); const id = idProp || auto; const listId = `${id}-list`;
  const wrap = useRef(null); const list = useRef(null);
  const [open, setOpen] = useState(false); const [active, setActive] = useState(-1); const typed = useRef({ s: '', t: 0 });
  const items = useMemo(() => (placeholder !== undefined ? [{ value: '', label: placeholder, isPlaceholder: true }, ...options] : options), [options, placeholder]);
  const current = items.findIndex((o) => String(o.value) === String(value ?? ''));
  const shown = current >= 0 ? items[current] : null;
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, wrap);
  const up = useFlip(open, wrap, 260);

  const choose = (i) => {
    const o = items[i]; if (!o) return;
    onChange?.({ target: { name, value: o.value }, currentTarget: { name, value: o.value } });
    setOpen(false);
  };
  const show = () => { if (disabled) return; setActive(current >= 0 ? current : 0); setOpen(true); };
  useEffect(() => { if (open && list.current && active >= 0) list.current.children[active]?.scrollIntoView({ block: 'nearest' }); }, [open, active]);

  const onKeyDown = (e) => {
    if (disabled) return;
    const last = items.length - 1;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) show(); else setActive((a) => Math.min(last, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (!open) show(); else setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Home' && open) { e.preventDefault(); setActive(0); }
    else if (e.key === 'End' && open) { e.preventDefault(); setActive(last); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!open) show(); else choose(active); }
    else if (e.key === 'Tab') setOpen(false);
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      const now = Date.now(); typed.current = { s: (now - typed.current.t < 700 ? typed.current.s : '') + e.key.toLowerCase(), t: now };
      const hit = items.findIndex((o) => String(o.label).toLowerCase().startsWith(typed.current.s));
      if (hit >= 0) { if (!open) show(); setActive(hit); }
    }
  };

  return (
    <div ref={wrap} className="relative">
      <button ref={ref} id={id} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-label={ariaLabel} aria-invalid={!!error}
        aria-activedescendant={open && active >= 0 ? `${id}-opt-${active}` : undefined} disabled={disabled} onClick={() => (open ? close() : show())} onKeyDown={onKeyDown}
        className={clsx(triggerBase, error ? 'border-bad' : 'border-line', 'h-11', className)} {...rest}>
        <span className={clsx('truncate', (!shown || shown.isPlaceholder) && 'text-subtle')}>{shown ? shown.label : (placeholder ?? 'Select')}</span>
        <ChevronDown size={16} className={clsx('shrink-0 text-subtle transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <ul ref={list} id={listId} role="listbox" aria-labelledby={id} tabIndex={-1} className={clsx(panelBase, 'max-h-60 overflow-auto py-1', up ? 'bottom-full mb-1' : 'top-full mt-1')}>
          {items.map((o, i) => (
            <li key={`${o.value}-${i}`} id={`${id}-opt-${i}`} role="option" aria-selected={i === current} onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(i)}
              className={clsx('flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-sm', i === active && 'bg-brand/10', o.isPlaceholder && 'text-subtle', i === current && 'font-semibold')}>
              <span className="truncate">{o.label}</span>{i === current && <Check size={15} className="shrink-0 text-brand" aria-hidden />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const pad = (n) => String(n).padStart(2, '0');
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null; };
const HOURS = Array.from({ length: 24 }, (_, i) => ({ value: pad(i), label: pad(i) }));
const MINUTES = Array.from({ length: 12 }, (_, i) => ({ value: pad(i * 5), label: pad(i * 5) }));

/** Drop-in replacement for type="date" and type="datetime-local". Values use the same strings the browser inputs use. */
export const DatePicker = forwardRef(function DatePicker({ id: idProp, name, value, onChange, withTime = false, min, max, placeholder, disabled, className, error, 'aria-label': ariaLabel, ...rest }, ref) {
  const auto = useId(); const id = idProp || auto;
  const wrap = useRef(null); const [open, setOpen] = useState(false);
  const picked = parseKey(value); const time = /T(\d{2}):(\d{2})/.exec(value || '');
  const hh = time ? time[1] : '09'; const mm = time ? time[2] : '00';
  const [view, setView] = useState(() => picked || new Date());
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, wrap);
  const up = useFlip(open, wrap, 380);
  useEffect(() => { if (open) setView(picked || new Date()); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [open]);

  const emit = (v) => onChange?.({ target: { name, value: v }, currentTarget: { name, value: v } });
  const minD = parseKey(min); const maxD = parseKey(max);
  const blocked = (d) => (minD && d < minD) || (maxD && d > maxD);
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7;
  const total = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: total }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1))];
  const today = toKey(new Date());
  const label = picked ? `${picked.getDate()} ${MONTHS[picked.getMonth()].slice(0, 3)} ${picked.getFullYear()}${withTime && time ? `, ${hh}:${mm}` : ''}` : null;
  const pickDay = (d) => { emit(withTime ? `${toKey(d)}T${hh}:${mm}` : toKey(d)); if (!withTime) setOpen(false); };
  const setTime = (h, m) => { const day = picked || new Date(); emit(`${toKey(day)}T${h}:${m}`); };

  return (
    <div ref={wrap} className="relative">
      <button ref={ref} id={id} type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={ariaLabel} aria-invalid={!!error} disabled={disabled} onClick={() => setOpen((o) => !o)}
        className={clsx(triggerBase, error ? 'border-bad' : 'border-line', 'h-11', className)} {...rest}>
        <span className={clsx('truncate', !label && 'text-subtle')}>{label || placeholder || (withTime ? 'Pick date and time' : 'Pick a date')}</span>
        <Calendar size={16} className="shrink-0 text-subtle" aria-hidden />
      </button>
      {open && (
        <div role="dialog" aria-label="Choose a date" className={clsx(panelBase, 'w-[19rem] max-w-[calc(100vw-2rem)] p-3', up ? 'bottom-full mb-1' : 'top-full mt-1')}>
          <div className="mb-2 flex items-center justify-between">
            <button type="button" aria-label="Previous month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} className="grid h-9 w-9 place-items-center rounded-md hover:bg-brand/10"><ChevronLeft size={17} aria-hidden /></button>
            <p className="text-sm font-semibold" aria-live="polite">{MONTHS[view.getMonth()]} {view.getFullYear()}</p>
            <button type="button" aria-label="Next month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} className="grid h-9 w-9 place-items-center rounded-md hover:bg-brand/10"><ChevronRight size={17} aria-hidden /></button>
          </div>
          <div className="grid grid-cols-7 text-center text-xs text-subtle">{DAYS.map((d) => <span key={d} className="py-1">{d}</span>)}</div>
          <div className="grid grid-cols-7 gap-y-0.5 text-center">
            {cells.map((d, i) => d
              ? <button key={i} type="button" disabled={blocked(d)} onClick={() => pickDay(d)} aria-label={`${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`} aria-pressed={picked ? toKey(d) === toKey(picked) : false}
                  className={clsx('mx-auto grid h-9 w-9 place-items-center rounded-md text-sm disabled:opacity-30', picked && toKey(d) === toKey(picked) ? 'bg-brand font-semibold text-white' : 'hover:bg-brand/10', toKey(d) === today && !(picked && toKey(d) === toKey(picked)) && 'border border-brand/50')}>{d.getDate()}</button>
              : <span key={i} />)}
          </div>
          {withTime && (
            <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
              <span className="text-sm text-muted">Time</span>
              <div className="w-20"><ListboxSelect aria-label="Hour" value={hh} options={HOURS} onChange={(e) => setTime(e.target.value, mm)} className="h-10" /></div>
              <span aria-hidden>:</span>
              <div className="w-20"><ListboxSelect aria-label="Minute" value={MINUTES.some((m) => m.value === mm) ? mm : '00'} options={MINUTES} onChange={(e) => setTime(hh, e.target.value)} className="h-10" /></div>
              <button type="button" onClick={close} className="ml-auto h-10 rounded-md bg-brand px-3 text-sm font-semibold text-white">Done</button>
            </div>
          )}
          <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-sm">
            <button type="button" onClick={() => pickDay(new Date())} disabled={blocked(new Date())} className="h-9 rounded-md px-2 font-semibold text-brand hover:bg-brand/10 disabled:opacity-40">Today</button>
            {value && <button type="button" onClick={() => { emit(''); setOpen(false); }} className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-muted hover:bg-brand/10"><X size={14} aria-hidden />Clear</button>}
          </div>
        </div>
      )}
    </div>
  );
});
