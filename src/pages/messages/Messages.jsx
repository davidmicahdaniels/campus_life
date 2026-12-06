import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Send, MessageCircle, Pencil, Trash2, Check, X, Flag, Loader2, ChevronUp } from 'lucide-react';
import { Avatar, VerifiedMark } from '../../components/common/Card';
import { EmptyState, ErrorState } from '../../components/common/Feedback';
import { ReportButton } from '../../components/common/Misc';
import Button from '../../components/common/Button';
import { SearchInput } from '../../components/forms/Fields';
import { RowSkeleton } from '../../components/loaders/Skeletons';
import { useConfirm } from '../../components/modals/Modal';
import { messagesApi, notificationsApi } from '../../services/api';
import { subscribeMessages } from '../../services/realtime';
import { useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useNotifications } from '../../context/NotificationsContext';
import { timeAgo, fmtTime, fmtDate, clsx } from '../../utils/format';

const lastSeenKey = (id) => `cl_read_${id}`;

function ConversationList({ items, loading, error, reload, activeId, me }) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => items.filter((c) => !q || c.participant?.full_name.toLowerCase().includes(q.toLowerCase())), [items, q]);
  return (
    <div className="flex h-full flex-col">
      <div className="space-y-3 border-b border-line p-4"><h1 className="text-xl font-bold">Messages</h1><SearchInput value={q} onChange={setQ} placeholder="Search conversations" /></div>
      <div className="flex-1 overflow-y-auto">
        {error ? <div className="p-4"><ErrorState error={error} onRetry={reload} /></div> : loading && !items.length ? <div className="p-4"><RowSkeleton n={5} /></div> : !filtered.length ? <EmptyState compact icon={MessageCircle} className="m-4 border-0" title="No conversations" message="Open a listing, service, room or profile and press its message button to start chatting." action={<div className="flex flex-wrap justify-center gap-2"><Button to="/marketplace" size="sm" variant="secondary">Marketplace</Button><Button to="/services" size="sm" variant="secondary">Services</Button><Button to="/roommates" size="sm" variant="secondary">Roommates</Button></div>} /> : (
          <ul>{filtered.map((c) => {
            const lm = c.last_message; const unread = lm && lm.sender_id !== me && new Date(lm.created_at) > new Date(localStorage.getItem(lastSeenKey(c.id)) || 0) && c.id !== activeId;
            return (
              <li key={c.id}><Link to={`/messages/${c.id}`} className={clsx('flex items-center gap-3 border-b border-line/60 px-4 py-3.5 transition hover:bg-surface-2', c.id === activeId && 'bg-brand-soft/60')}>
                <Avatar person={c.participant} size="md" />
                <div className="min-w-0 flex-1"><div className="flex items-baseline justify-between gap-2"><p className={clsx('truncate text-sm', unread ? 'font-bold' : 'font-semibold')}>{c.participant?.full_name}</p><span className="shrink-0 text-xs text-subtle">{timeAgo(c.updated_at)}</span></div>
                  <p className={clsx('truncate text-sm', unread ? 'font-semibold text-fg' : 'text-muted')}>{lm ? `${lm.sender_id === me ? 'You: ' : ''}${lm.deleted ? 'Message deleted' : lm.content}` : 'Say hello'}</p></div>
                {unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
              </Link></li>);
          })}</ul>)}
      </div>
    </div>
  );
}

function Bubble({ m, mine, grouped, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false); const [text, setText] = useState(m.content);
  if (m.deleted) return <div className={clsx('flex', mine ? 'justify-end' : 'justify-start')}><p className="rounded-lg border border-dashed border-line px-3.5 py-2 text-sm italic text-subtle">This message was deleted</p></div>;
  return (
    <div className={clsx('group flex items-end gap-1.5', mine ? 'flex-row-reverse' : 'flex-row')}>
      <div className={clsx('max-w-[82%] rounded-lg px-3.5 py-2 text-[15px] sm:max-w-[70%]', 'rounded-2xl', mine ? clsx('bg-brand text-brand-fg', !grouped && 'rounded-br-sm') : clsx('border border-line bg-surface', !grouped && 'rounded-bl-sm'), m.pending && 'opacity-60')}>
        {editing ? <div className="flex items-center gap-1.5"><input autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { onEdit(m, text); setEditing(false); } if (e.key === 'Escape') setEditing(false); }} className="min-w-[10rem] rounded-lg bg-white/20 px-2 py-1 text-sm outline-none" aria-label="Edit message" /><button onClick={() => { onEdit(m, text); setEditing(false); }} aria-label="Save"><Check size={16} /></button><button onClick={() => setEditing(false)} aria-label="Cancel"><X size={16} /></button></div>
          : <p className="whitespace-pre-wrap break-words">{m.content}</p>}
        <p className={clsx('mt-0.5 text-right text-xs', mine ? 'text-brand-fg/70' : 'text-subtle')}>{fmtTime(m.created_at)}{m.edited_at ? ' · edited' : ''}{m.pending ? ' · sending' : ''}</p>
      </div>
      {mine && !m.pending && !editing && <div className="flex gap-0.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100"><button onClick={() => { setText(m.content); setEditing(true); }} aria-label="Edit message" className="rounded-md p-1.5 text-subtle hover:bg-surface-2 hover:text-fg"><Pencil size={14} /></button><button onClick={() => onDelete(m)} aria-label="Delete message" className="rounded-md p-1.5 text-subtle hover:bg-surface-2 hover:text-bad"><Trash2 size={14} /></button></div>}
    </div>
  );
}

function Thread({ id, me, onActivity }) {
  const toast = useToast(); const confirm = useConfirm(); const nav = useNavigate(); const { refresh } = useNotifications();
  const [conv, setConv] = useState(null); const [msgs, setMsgs] = useState([]); const [meta, setMeta] = useState(null); const [err, setErr] = useState(null); const [loading, setLoading] = useState(true); const [more, setMore] = useState(false);
  const [text, setText] = useState(''); const [sending, setSending] = useState(false);
  const end = useRef(null); const box = useRef(null); const stick = useRef(true);

  useEffect(() => {
    let alive = true; setLoading(true); setErr(null); setMsgs([]); setConv(null);
    Promise.all([messagesApi.conversation(id), messagesApi.messages(id, { limit: 30 })]).then(([c, m]) => { if (!alive) return; setConv(c.data); setMsgs(m.data); setMeta(m.meta); setLoading(false); stick.current = true; localStorage.setItem(lastSeenKey(id), new Date().toISOString()); onActivity(); })
      .catch((e) => { if (alive) { setErr(e); setLoading(false); } });
    // clear this conversation's unread message notifications
    notificationsApi.list({ type: 'message', unread: 'true', limit: 50 }).then(async (r) => { const mine = r.data.filter((n) => n.reference_id === id); await Promise.all(mine.map((n) => notificationsApi.markRead(n.id))); if (mine.length) refresh(); }).catch(() => {});
    return () => { alive = false; };
    // eslint-disable-next-line
  }, [id]);

  useEffect(() => subscribeMessages(({ type, row }) => {
    setMsgs((cur) => {
      if (type === 'INSERT') return cur.some((m) => m.id === row.id) ? cur : [...cur.filter((m) => !(m.pending && m.content === row.content && row.sender_id === me)), row];
      if (type === 'UPDATE') return cur.map((m) => (m.id === row.id ? { ...m, ...row } : m));
      if (type === 'DELETE') return cur.filter((m) => m.id !== row.id);
      return cur;
    });
    if (type === 'INSERT') { localStorage.setItem(lastSeenKey(id), new Date().toISOString()); onActivity(); refresh(); }
  }, id), [id, me]); // eslint-disable-line

  useEffect(() => { if (stick.current) end.current?.scrollIntoView({ block: 'end' }); }, [msgs]);

  async function loadEarlier() {
    setMore(true); const el = box.current; const prevH = el.scrollHeight;
    try { const r = await messagesApi.messages(id, { limit: 30, page: meta.page + 1 }); stick.current = false; setMsgs((c) => [...r.data, ...c]); setMeta(r.meta); requestAnimationFrame(() => { el.scrollTop = el.scrollHeight - prevH; }); } catch (e) { toast.error(e.message); } finally { setMore(false); }
  }
  async function send() {
    const content = text.trim(); if (!content || sending) return;
    const temp = { id: `tmp-${Date.now()}`, conversation_id: id, sender_id: me, content, created_at: new Date().toISOString(), pending: true };
    stick.current = true; setMsgs((c) => [...c, temp]); setText(''); setSending(true);
    try { const r = await messagesApi.send(id, content); setMsgs((c) => { const has = c.some((m) => m.id === r.data.id); return has ? c.filter((m) => m.id !== temp.id) : c.map((m) => (m.id === temp.id ? r.data : m)); }); onActivity(); } catch (e) { setMsgs((c) => c.filter((m) => m.id !== temp.id)); setText(content); toast.error(e.fieldErrors?.content || e.message); } finally { setSending(false); }
  }
  async function edit(m, content) { if (!content.trim() || content === m.content) return; try { const r = await messagesApi.edit(m.id, content.trim()); setMsgs((c) => c.map((x) => (x.id === m.id ? r.data : x))); onActivity(); } catch (e) { toast.error(e.fieldErrors?.content || e.message); } }
  async function del(m) { if (!(await confirm({ title: 'Delete message?', message: 'It will be removed for everyone in this conversation.', danger: true, confirmLabel: 'Delete' }))) return; try { await messagesApi.remove(m.id); setMsgs((c) => c.map((x) => (x.id === m.id ? { ...x, deleted: true, content: '' } : x))); onActivity(); } catch (e) { toast.error(e.message); } }

  if (err) return <div className="p-6"><ErrorState error={err} onRetry={() => nav(0)} /></div>;
  const p = conv?.participant;
  let lastDay = '';
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-line px-3 py-3 sm:px-5">
        <button onClick={() => nav('/messages')} aria-label="Back to conversations" className="rounded-lg p-2 text-muted hover:bg-surface-2 lg:hidden"><ArrowLeft size={20} /></button>
        {p ? <Link to={`/students/${p.id}`} className="flex min-w-0 items-center gap-3"><Avatar person={p} /><div className="min-w-0"><p className="truncate font-bold leading-tight">{p.full_name} {p.is_verified && <VerifiedMark />}</p><p className="truncate text-xs text-subtle">{p.department}</p></div></Link> : <div className="skeleton h-10 w-48" />}
        <div className="ml-auto">{p && <ReportButton contentType="user" contentId={p.id} label="" variant="ghost" className="!px-2.5" />}</div>
      </header>
      <div ref={box} onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} className="flex-1 space-y-2 overflow-y-auto bg-bg/60 px-3 py-4 sm:px-5">
        {meta && meta.page < meta.totalPages && <div className="text-center"><button onClick={loadEarlier} disabled={more} className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-muted hover:text-fg">{more ? <Loader2 size={13} className="animate-spin" /> : <ChevronUp size={13} />}Load earlier messages</button></div>}
        {loading ? <RowSkeleton n={4} /> : !msgs.length ? <EmptyState compact icon={MessageCircle} className="mx-auto mt-10 max-w-xs border-0" title="No messages yet" message={`Say hi to ${p?.full_name?.split(' ')[0] || 'them'}!`} /> : msgs.map((m, i) => {
          const day = fmtDate(m.created_at, { weekday: 'long', day: 'numeric', month: 'short' }); const showDay = day !== lastDay; lastDay = day;
          const prev = msgs[i - 1]; const grouped = !showDay && !!prev && prev.sender_id === m.sender_id && !prev.deleted && new Date(m.created_at) - new Date(prev.created_at) < 5 * 60 * 1000;
          return <div key={m.id} className={grouped ? '-mt-1' : undefined}>{showDay && <p className="my-3 text-center text-xs font-semibold text-subtle"><span className="rounded-full bg-surface-2 px-3 py-1">{day}</span></p>}<Bubble m={m} mine={m.sender_id === me} grouped={grouped} onEdit={edit} onDelete={del} /></div>;
        })}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 border-t border-line bg-surface p-3 safe-b sm:px-5">
        <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} rows={1} maxLength={2000} placeholder="Type a message…" aria-label="Message" className="max-h-32 min-h-[44px] flex-1 resize-none rounded-lg border border-line bg-surface-2 px-4 py-2.5 text-[15px] placeholder:text-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25" />
        <button type="submit" disabled={!text.trim() || sending} aria-label="Send message" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-fg transition hover:bg-brand-hover disabled:opacity-40"><Send size={18} /></button>
      </form>
    </div>
  );
}

export default function Messages() {
  useDocumentTitle('Messages');
  const { id } = useParams(); const { user } = useAuth();
  const [items, setItems] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(null);
  const load = useCallback(async () => { try { const r = await messagesApi.conversations({ limit: 50 }); setItems(r.data); setError(null); } catch (e) { setError(e); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => subscribeMessages(() => load()), [load]);
  return (
    <div className="-mx-4 -mt-6 flex h-[calc(100dvh-4rem-4.25rem)] overflow-hidden border-line bg-surface sm:-mx-6 lg:mx-0 lg:mt-0 lg:h-[calc(100vh-7.5rem)] lg:rounded-lg lg:border lg:shadow-card">
      <aside className={clsx('w-full shrink-0 border-r border-line lg:block lg:w-96', id ? 'hidden' : 'block')}><ConversationList items={items} loading={loading} error={error} reload={load} activeId={id} me={user.id} /></aside>
      <section className={clsx('min-w-0 flex-1', id ? 'block' : 'hidden lg:block')}>
        {id ? <Thread key={id} id={id} me={user.id} onActivity={load} /> : <div className="flex h-full items-center justify-center p-6"><EmptyState icon={MessageCircle} className="border-0" title="Select a conversation" message="Choose a chat from the list or message someone from a listing, event or profile." /></div>}
      </section>
    </div>
  );
}
