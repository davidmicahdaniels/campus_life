import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Flag, MessageCircle, Moon, Sun, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import Button, { IconButton } from './Button';
import { Modal } from '../modals/Modal';
import { Select, Textarea } from '../forms/Fields';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { adminApi, messagesApi } from '../../services/api';
import { REPORT_REASONS } from '../../constants/enums';
import { fileUrl } from '../../services/supabase/storage';
import { clsx } from '../../utils/format';
import Img from './Img';

export function ThemeToggle({ className, withLabel }) {
  const { isDark, toggle } = useTheme();
  if (withLabel) return <button onClick={toggle} className={clsx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted hover:bg-surface-2 hover:text-fg', className)}>{isDark ? <Sun size={18} /> : <Moon size={18} />}{isDark ? 'Light mode' : 'Dark mode'}</button>;
  return <IconButton icon={isDark ? Sun : Moon} label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle} className={className} />;
}

export const BackLink = ({ to, children = 'Back' }) => <Link to={to} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-brand"><ArrowLeft size={16} />{children}</Link>;

/** Opens (or finds) a one-to-one conversation and jumps to it. */
export function MessageButton({ userId, label = 'Message', variant = 'primary', size = 'md', className, full }) {
  const { user } = useAuth(); const nav = useNavigate(); const toast = useToast(); const [busy, setBusy] = useState(false);
  if (!user || userId === user.id) return null;
  return <Button variant={variant} size={size} loading={busy} icon={MessageCircle} className={clsx(full && 'w-full', className)} onClick={async () => {
    setBusy(true);
    try { const { data } = await messagesApi.openConversation({ participant_id: userId }); nav(`/messages/${data.id}`); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  }}>{label}</Button>;
}

/** "Report" action → POST /admin/reports (shared report endpoint). */
export function ReportButton({ contentType, contentId, variant = 'ghost', size = 'sm', label = 'Report', className }) {
  const { user } = useAuth(); const toast = useToast();
  const [open, setOpen] = useState(false); const [reason, setReason] = useState(''); const [details, setDetails] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState({});
  if (!user) return null;
  async function submit() {
    if (!reason) { setErr({ reason: 'Reason is required' }); return; }
    setBusy(true);
    try { const r = await adminApi.submitReport({ content_type: contentType, content_id: contentId, reason, details }); toast.success(r.message); setOpen(false); setReason(''); setDetails(''); setErr({}); }
    catch (e) { setErr(e.fieldErrors || {}); toast.error(e.message); } finally { setBusy(false); }
  }
  return (
    <>
      <Button variant={variant} size={size} icon={Flag} onClick={() => setOpen(true)} className={className}>{label}</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Report content" description="Tell moderators what is wrong. Reports are confidential." size="sm"
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button variant="danger" loading={busy} onClick={submit}>Submit report</Button></>}>
        <div className="space-y-4">
          <Select label="Reason" required options={REPORT_REASONS} placeholder="Choose a reason" value={reason} onChange={(e) => { setReason(e.target.value); setErr({}); }} error={err.reason || err.content_id} />
          <Textarea label="Details (optional)" rows={4} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Add any context that helps us review this." />
        </div>
      </Modal>
    </>
  );
}

/** Image gallery with thumbnails (falls back to a placeholder). */
export function Gallery({ images = [], alt, seed, icon, className }) {
  const [i, setI] = useState(0);
  const list = images.filter((p) => fileUrl(p));
  if (!list.length) return <Img alt={alt} seed={seed || alt} icon={icon} label={alt} className={clsx('aspect-[16/10] rounded-2xl', className)} />;
  const go = (d) => setI((x) => (x + d + list.length) % list.length);
  return (
    <div className={className}>
      <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-surface-2">
        <img src={fileUrl(list[i])} alt={`${alt} ${i + 1}`} className="h-full w-full object-cover" />
        {list.length > 1 && <>
          <button onClick={() => go(-1)} aria-label="Previous image" className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"><ChevronLeft size={20} /></button>
          <button onClick={() => go(1)} aria-label="Next image" className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"><ChevronRight size={20} /></button>
          <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">{i + 1}/{list.length}</span>
        </>}
      </div>
      {list.length > 1 && <div className="mt-2 flex gap-2 overflow-x-auto no-scrollbar">{list.map((p, idx) => <button key={p} onClick={() => setI(idx)} className={clsx('h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2', idx === i ? 'border-brand' : 'border-transparent opacity-70')}><img src={fileUrl(p)} alt="" className="h-full w-full object-cover" /></button>)}</div>}
    </div>
  );
}
