import { useRef, useState } from 'react';
import { ImagePlus, Loader2, X, FileText, UploadCloud } from 'lucide-react';
import { uploadFile, fileUrl, BUCKETS } from '../../services/supabase/storage';
import { useToast } from '../../context/ToastContext';
import { clsx } from '../../utils/format';

/**
 * Uploads images straight to Supabase Storage (architecture §13) and reports the storage PATHS.
 * value: string[] when max > 1, or string | null when max === 1.
 */
export function ImageUploader({ bucket, value, onChange, max = 1, label, hint, error, shape = 'rect' }) {
  const toast = useToast(); const input = useRef(null); const [busy, setBusy] = useState(0);
  const list = max === 1 ? (value ? [value] : []) : (value || []);
  const emit = (arr) => onChange(max === 1 ? (arr[0] ?? null) : arr);

  async function handle(files) {
    const room = max - list.length + (max === 1 ? 1 : 0);
    const picked = [...files].slice(0, Math.max(room, 0));
    if (files.length > picked.length) toast.warning(`You can add up to ${max} image${max > 1 ? 's' : ''}.`);
    setBusy(picked.length);
    const out = [];
    for (const f of picked) {
      try { out.push(await uploadFile(bucket, f)); } catch (e) { toast.error(e.message); }
      setBusy((b) => b - 1);
    }
    if (out.length) emit(max === 1 ? out : [...list, ...out]);
    if (input.current) input.current.value = '';
  }

  return (
    <div>
      {label && <p className="mb-1.5 text-sm font-semibold">{label}</p>}
      <div className={clsx('grid gap-3', max === 1 ? 'grid-cols-1' : 'grid-cols-3 sm:grid-cols-4')}>
        {list.map((p) => (
          <div key={p} className={clsx('group relative overflow-hidden border border-line bg-surface-2', shape === 'round' ? 'h-28 w-28 rounded-full' : max === 1 ? 'h-40 w-full rounded-2xl sm:w-72' : 'aspect-square rounded-xl')}>
            <img src={fileUrl(p)} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => emit(list.filter((x) => x !== p))} aria-label="Remove image" className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white opacity-100 transition hover:bg-bad sm:opacity-0 sm:group-hover:opacity-100"><X size={14} /></button>
          </div>
        ))}
        {Array.from({ length: busy }, (_, i) => <div key={`b${i}`} className={clsx('flex items-center justify-center border border-dashed border-line bg-surface-2', max === 1 ? 'h-40 w-full rounded-2xl sm:w-72' : 'aspect-square rounded-xl')}><Loader2 className="animate-spin text-brand" /></div>)}
        {(max === 1 ? !list.length && !busy : list.length + busy < max) && (
          <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); handle(e.dataTransfer.files); }}
            className={clsx('flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-line bg-surface-2/60 text-xs font-medium text-muted transition hover:border-brand hover:text-brand', shape === 'round' ? 'h-28 w-28 rounded-full' : max === 1 ? 'h-40 w-full rounded-2xl sm:w-72' : 'aspect-square rounded-xl')}>
            <ImagePlus size={22} /><span>{max === 1 ? 'Upload image' : 'Add'}</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple={max > 1} hidden onChange={(e) => handle(e.target.files)} />
      {error ? <p className="mt-1.5 text-xs font-medium text-bad">{error}</p> : hint && <p className="mt-1.5 text-xs text-subtle">{hint}</p>}
    </div>
  );
}

/** Single private document (PDF/image) → path in the private verification bucket. */
export function DocumentUploader({ value, onChange, label, error, hint, bucket = BUCKETS.verification }) {
  const toast = useToast(); const input = useRef(null); const [busy, setBusy] = useState(false);
  async function handle(file) {
    if (!file) return;
    setBusy(true);
    try { onChange(await uploadFile(bucket, file, { kind: 'document' })); } catch (e) { toast.error(e.message); } finally { setBusy(false); if (input.current) input.current.value = ''; }
  }
  return (
    <div>
      {label && <p className="mb-1.5 text-sm font-semibold">{label}</p>}
      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-brand"><FileText size={20} /></span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{value.split('/').pop()}</p><p className="text-xs text-ok">Uploaded to private storage</p></div>
          <button type="button" onClick={() => onChange(null)} aria-label="Remove document" className="rounded-lg p-1.5 text-subtle hover:bg-surface-3 hover:text-bad"><X size={18} /></button>
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); handle(e.dataTransfer.files[0]); }}
          className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface-2/60 px-4 py-8 text-sm text-muted transition hover:border-brand hover:text-brand">
          {busy ? <Loader2 className="animate-spin" /> : <UploadCloud size={26} />}<span className="font-semibold">{busy ? 'Uploading…' : 'Click or drag a file here'}</span><span className="text-xs text-subtle">PDF, JPG, PNG or WebP · max 10MB</span>
        </button>
      )}
      <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" hidden onChange={(e) => handle(e.target.files[0])} />
      {error ? <p className="mt-1.5 text-xs font-medium text-bad">{error}</p> : hint && <p className="mt-1.5 text-xs text-subtle">{hint}</p>}
    </div>
  );
}
