import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Link2, Maximize2, MessageCircle, Minimize2, Send, Trash2 } from 'lucide-react';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/Feedback';
import Button from '../components/common/Button';
import { Input, Textarea } from '../components/forms/Fields';
import { ReportButton } from '../components/common/Misc';
import { useConfirm } from '../components/modals/Modal';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { CONFIG } from '../constants/config';
import { groupSpaceApi } from '../services/api/groupSpaceApi';
import { clsx, fmtDate, fmtTime } from '../utils/format';

const POLL_MS = 6000;
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

function Chat({ api, id, manager, title }) {
  const { user } = useAuth(); const toast = useToast(); const confirm = useConfirm();
  const [msgs, setMsgs] = useState([]); const [loading, setLoading] = useState(true); const [text, setText] = useState(''); const [sending, setSending] = useState(false); const [down, setDown] = useState(false); const [full, setFull] = useState(false);
  const end = useRef(null); const box = useRef(null); const stick = useRef(true);
  const load = useCallback(async () => {
    try { const r = await api.messages(id, { limit: 50 }); setMsgs(r.data); setDown(false); } catch (e) { if (e.status === 403) toast.error(e.message); else setDown(true); } finally { setLoading(false); }
    // eslint-disable-next-line
  }, [api, id]);
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden) load(); }, POLL_MS); return () => clearInterval(t); }, [load]);
  useEffect(() => { if (stick.current) end.current?.scrollIntoView({ block: 'end' }); }, [msgs, full]);
  // Full screen: lock the page behind it and let Escape leave.
  useEffect(() => {
    if (!full) return undefined;
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setFull(false); };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); };
  }, [full]);
  async function send(e) {
    e.preventDefault(); const content = text.trim(); if (!content || sending) return;
    setSending(true); stick.current = true;
    try { const r = await api.send(id, content); setMsgs((c) => [...c, r.data]); setText(''); } catch (err) { toast.error(err.fieldErrors?.content || err.message); } finally { setSending(false); }
  }
  async function del(m) {
    if (!(await confirm({ title: 'Delete message?', message: 'It will be removed for everyone in the group.', danger: true, confirmLabel: 'Delete' }))) return;
    try { await api.removeMessage(id, m.id); setMsgs((c) => c.filter((x) => x.id !== m.id)); } catch (err) { toast.error(err.message); }
  }
  let lastDay = '';
  if (down) return <EmptyState compact icon={MessageCircle} title="Group chat is not ready yet" message="It is being set up. Please check back soon." />;
  return (
    <div className={clsx('flex flex-col bg-surface', full ? 'fixed inset-0 z-50 h-dvh' : 'h-[28rem] rounded-lg border border-line')} role={full ? 'dialog' : undefined} aria-label={full ? `${title} chat` : undefined}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-2">
        <p className="truncate text-sm font-semibold">{full ? title : 'Group chat'}</p>
        <button type="button" onClick={() => setFull((f) => !f)} aria-label={full ? 'Exit full screen' : 'Open the chat full screen'} className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-muted hover:bg-surface-2 hover:text-fg">{full ? <Minimize2 size={15} aria-hidden /> : <Maximize2 size={15} aria-hidden />}{full ? 'Close' : 'Full screen'}</button>
      </div>
      <div ref={box} onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} className="flex-1 space-y-1 overflow-y-auto bg-bg/60 px-3 py-4">
        {loading ? <p className="py-10 text-center text-sm text-muted">Loading the chat...</p> : !msgs.length
          ? <EmptyState compact icon={MessageCircle} className="mx-auto mt-6 max-w-xs border-0" title="No messages yet" message="Say hello to the group." />
          : msgs.map((m, i) => {
            const mine = m.sender_id === user.id; const day = fmtDate(m.created_at); const showDay = day !== lastDay; lastDay = day;
            const prev = msgs[i - 1]; const grouped = !showDay && prev && prev.sender_id === m.sender_id && new Date(m.created_at) - new Date(prev.created_at) < 5 * 60 * 1000;
            return (
              <div key={m.id} className={grouped ? undefined : 'pt-2'}>
                {showDay && <p className="my-2 text-center text-xs font-semibold text-subtle"><span className="rounded-full bg-surface-2 px-3 py-1">{day}</span></p>}
                <div className={clsx('group flex items-end gap-1.5', mine ? 'flex-row-reverse' : 'flex-row')}>
                  <div className={clsx('max-w-[85%] rounded-2xl px-3.5 py-2 text-[15px] sm:max-w-[75%]', mine ? clsx('bg-brand text-brand-fg', !grouped && 'rounded-br-sm') : clsx('border border-line bg-surface', !grouped && 'rounded-bl-sm'))}>
                    {!mine && !grouped && <p className="mb-0.5 text-xs font-semibold text-brand">{m.sender?.full_name || 'Member'}</p>}
                    <p className="whitespace-pre-wrap break-words">{m.content}</p>
                    <p className={clsx('mt-0.5 text-right text-xs', mine ? 'text-brand-fg/70' : 'text-subtle')}>{fmtTime(m.created_at)}</p>
                  </div>
                  {!mine && <ReportButton contentType="group_message" contentId={m.id} label="Report" variant="ghost" size="xs" className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100" />}
                  {(mine || manager) && <button type="button" onClick={() => del(m)} aria-label="Delete message" className="rounded-md p-1.5 text-subtle opacity-100 hover:bg-surface-2 hover:text-bad sm:opacity-0 sm:group-hover:opacity-100"><Trash2 size={15} /></button>}
                </div>
              </div>
            );
          })}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex items-end gap-2 border-t border-line bg-surface p-3">
        <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e); } }} rows={1} maxLength={2000} placeholder="Message the group" aria-label="Message the group" className="max-h-32 min-h-[2.75rem] flex-1 resize-none rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25" />
        <button type="submit" disabled={!text.trim() || sending} aria-label="Send message" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-fg transition hover:bg-brand-hover disabled:opacity-40"><Send size={18} /></button>
      </form>
    </div>
  );
}

function Resources({ api, id, manager, onItems }) {
  const { user } = useAuth(); const toast = useToast(); const confirm = useConfirm();
  const [items, setItems] = useState([]); const [loading, setLoading] = useState(true); const [form, setForm] = useState({ title: '', url: '', description: '' }); const [errs, setErrs] = useState({}); const [saving, setSaving] = useState(false);
  const [down, setDown] = useState(false);
  const load = useCallback(async () => { try { const r = await api.resources(id, { limit: 50 }); setItems(r.data); setDown(false); } catch (e) { if (e.status === 403) toast.error(e.message); else setDown(true); } finally { setLoading(false); } /* eslint-disable-next-line */ }, [api, id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { onItems?.(items); /* eslint-disable-next-line */ }, [items]);
  async function add(e) {
    e.preventDefault(); setErrs({});
    const body = { title: form.title.trim(), url: form.url.trim(), ...(form.description.trim() ? { description: form.description.trim() } : {}) };
    const next = {}; if (body.title.length < 2) next.title = 'Give it a short title.'; if (!/^https?:\/\/\S+\.\S+/.test(body.url)) next.url = 'Paste a full link that starts with https://';
    if (Object.keys(next).length) { setErrs(next); return; }
    setSaving(true);
    try { const r = await api.addResource(id, body); setItems((c) => [r.data, ...c]); setForm({ title: '', url: '', description: '' }); toast.success('Resource added.'); } catch (err) { setErrs(err.fieldErrors || {}); toast.error(err.message); } finally { setSaving(false); }
  }
  async function del(r) {
    if (!(await confirm({ title: 'Remove this resource?', message: `"${r.title}" will be removed for the whole group.`, danger: true, confirmLabel: 'Remove' }))) return;
    try { await api.removeResource(id, r.id); setItems((c) => c.filter((x) => x.id !== r.id)); } catch (err) { toast.error(err.message); }
  }
  if (down) return <EmptyState compact icon={Link2} title="Resources are not ready yet" message="They are being set up. Please check back soon." />;
  return (
    <div className="space-y-5">
      <form onSubmit={add} className="grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-2" noValidate>
        <Input label="Title" value={form.title} error={errs.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Past questions 2025" maxLength={120} />
        <Input label="Link" value={form.url} error={errs.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} placeholder="https://" inputMode="url" />
        <div className="sm:col-span-2"><Textarea label="Note (optional)" rows={2} value={form.description} error={errs.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} maxLength={500} /></div>
        <div className="sm:col-span-2"><Button type="submit" loading={saving} icon={Link2}>Add resource</Button></div>
      </form>
      {loading ? <p className="text-center text-sm text-muted">Loading resources...</p> : !items.length
        ? <EmptyState compact icon={Link2} className="border-0" title="No resources yet" message="Share notes, past questions, videos or any useful link with the group." />
        : <ul className="divide-y divide-line rounded-lg border border-line">
          {items.map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline">{r.title}<ExternalLink size={14} aria-hidden /></a>
                <p className="text-xs text-subtle">{hostOf(r.url)} - added by {r.added_by_person?.full_name || 'a member'} on {fmtDate(r.created_at)}</p>
                {r.description && <p className="mt-1 text-sm text-muted">{r.description}</p>}
              </div>
              {(r.added_by === user.id || manager) && <button type="button" onClick={() => del(r)} aria-label={`Remove ${r.title}`} className="shrink-0 rounded-md p-2 text-subtle hover:bg-surface-2 hover:text-bad"><Trash2 size={16} /></button>}
            </li>
          ))}
        </ul>}
    </div>
  );
}

/** Chat and shared links for the members of a study group or a club. Anyone else is told to join. */
const WA_RE = /^https:\/\/(chat\.whatsapp\.com|wa\.me)\/\S+$/i;
const WA_TITLE = 'WhatsApp group';

/** The group's WhatsApp group: members open it, a manager sets it. It is stored as a pinned shared link. */
function WhatsApp({ api, id, items, manager, onChanged }) {
  const toast = useToast(); const [url, setUrl] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const wa = items.find((r) => WA_RE.test(r.url));
  async function save(e) {
    e.preventDefault(); const link = url.trim();
    if (!WA_RE.test(link)) { setErr('Paste the invite link, it starts with https://chat.whatsapp.com/'); return; }
    setBusy(true); setErr('');
    try { await api.addResource(id, { title: WA_TITLE, url: link, description: 'Join the group chat on WhatsApp.' }); setUrl(''); toast.success('WhatsApp link saved.'); onChanged(); } catch (x) { setErr(x.fieldErrors?.url || x.message); } finally { setBusy(false); }
  }
  async function clear() { setBusy(true); try { await api.removeResource(id, wa.id); toast.success('WhatsApp link removed.'); onChanged(); } catch (x) { toast.error(x.message); } finally { setBusy(false); } }
  if (!wa && !manager) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface-2/60 p-3">
      {wa ? (
        <>
          <a href={wa.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-md bg-[#128C4A] px-4 text-sm font-semibold text-white hover:bg-[#0f7a40]"><MessageCircle size={17} aria-hidden />Join the WhatsApp group</a>
          <p className="text-xs text-muted">Opens WhatsApp in a new tab.</p>
          {manager && <button type="button" onClick={clear} disabled={busy} className="ml-auto text-xs font-semibold text-muted hover:text-bad">Remove link</button>}
        </>
      ) : (
        <form onSubmit={save} className="flex w-full flex-wrap items-start gap-2" noValidate>
          <div className="min-w-[14rem] flex-1"><Input aria-label="WhatsApp group invite link" value={url} error={err} onChange={(e) => setUrl(e.target.value)} placeholder="https://chat.whatsapp.com/..." inputMode="url" /></div>
          <Button type="submit" loading={busy}>Add WhatsApp group</Button>
          <p className="w-full text-xs text-muted">Members will see a button to join your WhatsApp group.</p>
        </form>
      )}
    </div>
  );
}

export default function GroupSpace({ base, id, title = 'Group', member, manager }) {
  const [tab, setTab] = useState('chat'); const [items, setItems] = useState([]); const [version, setVersion] = useState(0);
  const api = useMemo(() => groupSpaceApi(base), [base]);
  useEffect(() => { if (!member || CONFIG.useMockApi) return; api.resources(id, { limit: 50 }).then((r) => setItems(r.data)).catch(() => {}); }, [api, id, member, version]);
  if (CONFIG.useMockApi) return null;
  const tabs = [['chat', 'Chat', MessageCircle], ['resources', 'Resources', Link2]];
  return (
    <Card className="p-5 sm:p-7">
      <h2 className="mb-3 text-lg font-bold">Group space</h2>
      {!member ? <p className="rounded-md bg-surface-2 p-4 text-sm text-muted">Join to see the group chat and shared resources.</p> : (
        <>
          <WhatsApp api={api} id={id} items={items} manager={manager} onChanged={() => setVersion((v) => v + 1)} />
          <div role="tablist" aria-label="Group space" className="mb-4 flex gap-1 border-b border-line">
            {tabs.map(([k, label, Icon]) => (
              <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={clsx('inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-semibold', tab === k ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-fg')}><Icon size={16} aria-hidden />{label}</button>
            ))}
          </div>
          {tab === 'chat' ? <Chat api={api} id={id} manager={manager} title={title} /> : <Resources key={version} api={api} id={id} manager={manager} onItems={setItems} />}
        </>
      )}
    </Card>
  );
}
