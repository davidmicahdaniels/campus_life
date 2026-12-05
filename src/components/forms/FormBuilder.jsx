import { useMemo, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { Input, Textarea, Select, Checkbox, FieldWrap } from './Fields';
import { ImageUploader } from './ImageUploader';
import { LocationPicker } from '../common/MapView';
import Button from '../common/Button';
import { Modal } from '../modals/Modal';
import { validate } from '../../utils/validators';
import { toInputDateTime, toInputDate, fromInputDateTime } from '../../utils/format';
import { WEEKDAYS } from '../../constants/enums';
import { CONFIG } from '../../constants/config';
import { Switch } from './Fields';

/**
 * Schema-driven form. Field: { name, label, type, required, min, max, options, half, hint, placeholder, hidden(values), bucket, maxImages, lngName }
 * Types: text email password tel url number textarea select date datetime checkbox images image tags hours location section
 * Client validation mirrors the server messages; 422 field errors from Express are mapped back onto the fields.
 */
export default function FormBuilder({ fields: allFields, initial = {}, onSubmit, submitLabel = 'Save', onCancel, footerExtra, id = 'form', bare }) {
  // Fields the real API has no column for (cover images, avatar, logos) are hidden outside demo mode.
  const fields = useMemo(() => allFields.filter((f) => !(f.mockOnly && !CONFIG.useMockApi)), [allFields]);
  const init = useMemo(() => {
    const v = { ...initial };
    fields.forEach((f) => {
      if (f.type === 'datetime') v[f.name] = toInputDateTime(initial[f.name]);
      else if (f.type === 'date') v[f.name] = toInputDate(initial[f.name]);
      else if (f.type === 'tags') v[f.name] = initial[f.name] || [];
      else if (f.type === 'images') v[f.name] = initial[f.name] || [];
      else if (f.type === 'hours') v[f.name] = initial[f.name] || {};
      else if (f.type === 'checkbox') v[f.name] = !!initial[f.name];
      else if (v[f.name] === undefined || v[f.name] === null) { if (f.type !== 'location') v[f.name] = f.default ?? ''; }
    });
    return v;
    // eslint-disable-next-line
  }, []);
  const [values, setValues] = useState(init);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (name, v) => { setValues((s) => ({ ...s, [name]: v })); if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined })); };

  async function submit(e) {
    e.preventDefault();
    const errs = validate(fields, values);
    setErrors(errs); setFormError('');
    if (Object.keys(errs).length) {
      setFormError('Please fix the highlighted fields.');
      document.getElementById(`${id}-${Object.keys(errs)[0]}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    const payload = {};
    fields.forEach((f) => {
      if (f.type === 'section') return;
      const v = values[f.name];
      if (f.type === 'datetime') payload[f.name] = fromInputDateTime(v);
      else if (f.type === 'number') payload[f.name] = v === '' || v === null ? null : Number(v);
      else if (f.type === 'location') { payload[f.name] = v ?? null; payload[f.lngName] = values[f.lngName] ?? null; }
      else if (f.type === 'checkbox') payload[f.name] = !!v;
      else payload[f.name] = typeof v === 'string' ? v.trim() : v;
    });
    setBusy(true);
    try { await onSubmit(payload, values); } catch (err) {
      if (err.fieldErrors && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      setFormError(err.message || 'Something went wrong');
    } finally { setBusy(false); }
  }

  const render = (f) => {
    if (f.hidden?.(values)) return null;
    const common = { label: f.label, required: typeof f.required === 'function' ? f.required(values) : f.required, hint: f.hint, error: errors[f.name] };
    const wrap = (node) => <div key={f.name} id={`${id}-${f.name}`} className={f.half ? 'sm:col-span-1' : 'sm:col-span-2'}>{node}</div>;
    switch (f.type) {
      case 'section': return <div key={f.label} className="sm:col-span-2"><h3 className="border-b border-line pb-1.5 pt-2 text-sm font-bold text-subtle">{f.label}</h3></div>;
      case 'textarea': return wrap(<Textarea {...common} rows={f.rows || 4} maxLength={f.max} placeholder={f.placeholder} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} />);
      case 'select': return wrap(<Select {...common} options={f.options} placeholder={f.placeholder ?? 'Select…'} value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} />);
      case 'checkbox': return wrap(<Checkbox label={f.label} error={errors[f.name]} checked={values[f.name]} onChange={(v) => set(f.name, v)} />);
      case 'images': return wrap(<ImageUploader bucket={f.bucket} max={f.maxImages || 5} label={f.label} hint={f.hint} error={errors[f.name]} value={values[f.name]} onChange={(v) => set(f.name, v)} />);
      case 'image': return wrap(<ImageUploader bucket={f.bucket} max={1} shape={f.shape} label={f.label} hint={f.hint} error={errors[f.name]} value={values[f.name] || null} onChange={(v) => set(f.name, v)} />);
      case 'tags': return wrap(<TagsInput {...common} value={values[f.name]} onChange={(v) => set(f.name, v)} placeholder={f.placeholder} />);
      case 'hours': return wrap(<HoursEditor label={f.label} value={values[f.name]} onChange={(v) => set(f.name, v)} />);
      case 'location': return wrap(
        <FieldWrap label={f.label} hint={f.hint || 'Click the map or drag the pin to set the exact location.'} error={errors[f.name]}>
          <LocationPicker value={values[f.name] != null && values[f.lngName] != null && values[f.name] !== '' ? [Number(values[f.name]), Number(values[f.lngName])] : null} onChange={([a, b]) => { set(f.name, a); set(f.lngName, b); }} />
          <div className="mt-2 grid grid-cols-2 gap-3"><Input aria-label="Latitude" type="number" step="any" placeholder="Latitude" value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)} /><Input aria-label="Longitude" type="number" step="any" placeholder="Longitude" value={values[f.lngName] ?? ''} onChange={(e) => set(f.lngName, e.target.value)} /></div>
        </FieldWrap>);
      default: return wrap(<Input {...common} type={f.type === 'datetime' ? 'datetime-local' : f.type || 'text'} step={f.type === 'number' ? (f.step || 'any') : undefined} min={f.type === 'number' ? f.min : undefined} max={f.type === 'number' ? f.max : undefined} maxLength={f.type !== 'number' ? f.max : undefined} placeholder={f.placeholder} autoComplete={f.autoComplete} value={values[f.name] ?? ''} onChange={(e) => set(f.name, e.target.value)} />);
    }
  };

  return (
    <form onSubmit={submit} noValidate id={id}>
      {formError && <div className="mb-4 flex items-start gap-2 rounded-md bg-bad-soft px-3.5 py-3 text-sm text-bad" role="alert"><AlertCircle size={18} className="mt-0.5 shrink-0" /><span>{formError}</span></div>}
      <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">{fields.map(render)}</div>
      {!bare && (
        <div className="mt-6 flex flex-col-reverse items-stretch justify-end gap-2 sm:flex-row sm:items-center">
          {footerExtra}
          {onCancel && <Button variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button>}
          <Button type="submit" loading={busy}>{submitLabel}</Button>
        </div>
      )}
    </form>
  );
}

export function FormModal({ open, onClose, title, description, size = 'md', ...form }) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size={size}>
      <FormBuilder {...form} onCancel={onClose} />
    </Modal>
  );
}

function TagsInput({ label, hint, error, value = [], onChange, placeholder = 'Type and press Enter' }) {
  const [text, setText] = useState('');
  const add = () => { const t = text.trim(); if (t && !value.includes(t)) onChange([...value, t]); setText(''); };
  return (
    <FieldWrap label={label} hint={hint} error={error}>
      <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-line bg-surface p-2 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25">
        {value.map((t) => <span key={t} className="inline-flex items-center gap-1 rounded bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">{t}<button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remove ${t}`}><X size={12} /></button></span>)}
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1)); }} onBlur={add} placeholder={value.length ? '' : placeholder} className="h-7 min-w-[8rem] flex-1 bg-transparent px-1.5 text-sm outline-none placeholder:text-subtle" />
      </div>
    </FieldWrap>
  );
}

function HoursEditor({ label, value = {}, onChange }) {
  const get = (k) => value[k] || 'closed';
  const setDay = (k, v) => onChange({ ...value, [k]: v });
  return (
    <FieldWrap label={label} hint="Times use the 24-hour clock. Toggle a day off to mark it closed.">
      <div className="divide-y divide-line rounded-md border border-line">
        {WEEKDAYS.map(({ key, label: l }) => {
          const open = get(key) !== 'closed'; const [o, c] = open ? get(key).split('-') : ['08:00', '18:00'];
          return (
            <div key={key} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
              <span className="w-24 text-sm font-medium">{l}</span>
              <div className="w-24"><Switch checked={open} onChange={(on) => setDay(key, on ? `${o}-${c}` : 'closed')} label={open ? 'Open' : 'Closed'} /></div>
              {open && <div className="flex items-center gap-2"><input type="time" value={o} onChange={(e) => setDay(key, `${e.target.value}-${c}`)} className="h-9 rounded-lg border border-line bg-surface px-2 text-sm" aria-label={`${l} opens`} /><span className="text-subtle">to</span><input type="time" value={c} onChange={(e) => setDay(key, `${o}-${e.target.value}`)} className="h-9 rounded-lg border border-line bg-surface px-2 text-sm" aria-label={`${l} closes`} /></div>}
            </div>
          );
        })}
      </div>
    </FieldWrap>
  );
}
