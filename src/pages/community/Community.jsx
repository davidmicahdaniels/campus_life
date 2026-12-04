import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Send, Pencil, Trash2, ImagePlus, X, Loader2, MoreHorizontal, MessagesSquare, Check } from 'lucide-react';
import { Card, Avatar, PersonChip } from '../../components/common/Card';
import { PageHeader, EmptyState, ErrorState } from '../../components/common/Feedback';
import { ReportButton } from '../../components/common/Misc';
import Button from '../../components/common/Button';
import Tabs from '../../components/common/Tabs';
import { RowSkeleton } from '../../components/loaders/Skeletons';
import { useConfirm } from '../../components/modals/Modal';
import { communityApi } from '../../services/api';
import { uploadFile, fileUrl, BUCKETS } from '../../services/supabase/storage';
import { useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { timeAgo, clsx } from '../../utils/format';

function Composer({ onPosted }) {
  const { user } = useAuth(); const toast = useToast();
  const [text, setText] = useState(''); const [media, setMedia] = useState([]); const [busy, setBusy] = useState(false); const [up, setUp] = useState(false); const [err, setErr] = useState('');
  async function pick(files) {
    const room = 4 - media.length; setUp(true);
    for (const f of [...files].slice(0, room)) { try { const p = await uploadFile(BUCKETS.community, f); setMedia((m) => [...m, p]); } catch (e) { toast.error(e.message); } }
    setUp(false);
  }
  async function post() {
    if (!text.trim()) { setErr('Write something to post'); return; }
    setBusy(true);
    try { const r = await communityApi.posts.create({ content: text.trim(), media }); setText(''); setMedia([]); setErr(''); onPosted(r.data); toast.success('Posted to the community'); } catch (e) { setErr(e.fieldErrors?.content || e.message); } finally { setBusy(false); }
  }
  return (
    <Card className="p-4">
      <div className="flex gap-3"><Avatar person={user} />
        <div className="min-w-0 flex-1">
          <textarea value={text} onChange={(e) => { setText(e.target.value); setErr(''); }} rows={text ? 3 : 2} maxLength={2000} placeholder={`What’s on your mind, ${user.full_name.split(' ')[0]}?`} aria-label="Create a post" className="w-full resize-none rounded-xl bg-surface-2 px-4 py-3 text-sm placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-brand/30" />
          {err && <p className="mt-1 text-xs font-medium text-bad">{err}</p>}
          {media.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{media.map((p) => <div key={p} className="relative h-20 w-20 overflow-hidden rounded-xl border border-line"><img src={fileUrl(p)} alt="" className="h-full w-full object-cover" /><button onClick={() => setMedia(media.filter((x) => x !== p))} aria-label="Remove image" className="absolute right-1 top-1 rounded-full bg-black/65 p-0.5 text-white"><X size={13} /></button></div>)}</div>}
          <div className="mt-3 flex items-center justify-between">
            <label className={clsx('flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted hover:bg-surface-2', media.length >= 4 && 'pointer-events-none opacity-40')}>{up ? <Loader2 size={17} className="animate-spin" /> : <ImagePlus size={17} />}Photo<input type="file" accept="image/*" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ''; }} /></label>
            <div className="flex items-center gap-3"><span className="text-xs text-subtle">{text.length}/2000</span><Button size="sm" icon={Send} loading={busy} onClick={post}>Post</Button></div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function Comments({ post, onCount }) {
  const { user, isAdmin } = useAuth(); const toast = useToast(); const confirm = useConfirm();
  const [items, setItems] = useState(null); const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [editing, setEditing] = useState(null); const [editText, setEditText] = useState('');
  useEffect(() => { communityApi.comments(post.id, { limit: 50 }).then((r) => setItems(r.data)).catch((e) => toast.error(e.message)); }, [post.id]); // eslint-disable-line
  async function add(e) {
    e.preventDefault(); if (!text.trim()) return; setBusy(true);
    try { const r = await communityApi.addComment(post.id, text.trim()); setItems((x) => [...x, r.data]); setText(''); onCount(1); } catch (er) { toast.error(er.fieldErrors?.content || er.message); } finally { setBusy(false); }
  }
  async function save(c) { try { const r = await communityApi.updateComment(c.id, editText); setItems((x) => x.map((i) => (i.id === c.id ? r.data : i))); setEditing(null); } catch (er) { toast.error(er.fieldErrors?.content || er.message); } }
  async function del(c) { if (!(await confirm({ title: 'Delete comment?', message: 'This cannot be undone.', danger: true, confirmLabel: 'Delete' }))) return; try { await communityApi.removeComment(c.id); setItems((x) => x.filter((i) => i.id !== c.id)); onCount(-1); } catch (er) { toast.error(er.message); } }
  return (
    <div className="mt-3 border-t border-line pt-3">
      {!items ? <RowSkeleton n={1} /> : <ul className="space-y-3">{items.map((c) => (
        <li key={c.id} className="flex gap-2.5"><Avatar person={c.author} size="sm" />
          <div className="min-w-0 flex-1"><div className="rounded-2xl bg-surface-2 px-3.5 py-2">
            <div className="flex items-baseline gap-2"><Link to={`/students/${c.author?.id}`} className="text-sm font-semibold hover:underline">{c.author?.full_name}</Link><span className="text-xs text-subtle">{timeAgo(c.created_at)}{c.edited ? ' · edited' : ''}</span></div>
            {editing === c.id ? <div className="mt-1 flex gap-2"><input value={editText} onChange={(e) => setEditText(e.target.value)} className="h-9 flex-1 rounded-lg border border-line bg-surface px-3 text-sm" aria-label="Edit comment" autoFocus /><Button size="sm" icon={Check} onClick={() => save(c)}>Save</Button></div> : <p className="mt-0.5 whitespace-pre-line text-sm">{c.content}</p>}
          </div>
            {(c.author_id === user.id || isAdmin) && editing !== c.id && <div className="mt-1 flex gap-3 pl-2 text-xs font-semibold text-subtle">{c.author_id === user.id && <button className="hover:text-fg" onClick={() => { setEditing(c.id); setEditText(c.content); }}>Edit</button>}<button className="hover:text-bad" onClick={() => del(c)}>Delete</button></div>}
          </div></li>))}
        {!items.length && <li className="text-center text-sm text-subtle">No comments yet — start the conversation.</li>}</ul>}
      <form onSubmit={add} className="mt-3 flex gap-2"><Avatar person={user} size="sm" /><input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Write a comment…" aria-label="Write a comment" className="h-9 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25" /><Button type="submit" size="sm" icon={Send} loading={busy} disabled={!text.trim()} aria-label="Send comment" /></form>
    </div>
  );
}

function PostCard({ post, onChange, onRemove }) {
  const { user, isAdmin } = useAuth(); const toast = useToast(); const confirm = useConfirm();
  const [open, setOpen] = useState(false); const [menu, setMenu] = useState(false); const [editing, setEditing] = useState(false); const [text, setText] = useState(post.content); const [expanded, setExpanded] = useState(false);
  const mine = post.author_id === user.id;
  async function like() {
    const next = { liked_by_me: !post.liked_by_me, likes_count: post.likes_count + (post.liked_by_me ? -1 : 1) };
    onChange({ ...post, ...next });
    try { const r = await communityApi.toggleLike(post.id); onChange({ ...post, liked_by_me: r.data.liked, likes_count: r.data.likes_count }); } catch (e) { onChange(post); toast.error(e.message); }
  }
  async function save() { try { const r = await communityApi.posts.update(post.id, { content: text }); onChange({ ...post, ...r.data }); setEditing(false); toast.success('Post updated'); } catch (e) { toast.error(e.fieldErrors?.content || e.message); } }
  async function del() { setMenu(false); if (!(await confirm({ title: 'Delete this post?', message: 'Comments and likes will be removed too.', danger: true, confirmLabel: 'Delete' }))) return; try { await communityApi.posts.remove(post.id); onRemove(post.id); toast.success('Post deleted'); } catch (e) { toast.error(e.message); } }
  const long = post.content.length > 280;
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2"><PersonChip person={post.author} sub={`${timeAgo(post.created_at)}${post.edited ? ' · edited' : ''}`} />
        <div className="relative"><button onClick={() => setMenu((m) => !m)} aria-label="Post options" className="rounded-lg p-1.5 text-subtle hover:bg-surface-2"><MoreHorizontal size={18} /></button>
          {menu && <><div className="fixed inset-0 z-10" onClick={() => setMenu(false)} /><div className="pop-in absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-pop">
            {mine && <button onClick={() => { setEditing(true); setMenu(false); }} className="flex w-full items-center gap-2 px-3.5 py-2 text-sm hover:bg-surface-2"><Pencil size={15} />Edit post</button>}
            {(mine || isAdmin) && <button onClick={del} className="flex w-full items-center gap-2 px-3.5 py-2 text-sm text-bad hover:bg-surface-2"><Trash2 size={15} />Delete post</button>}
            {!mine && <div className="px-1" onClick={() => setMenu(false)}><ReportButton contentType="post" contentId={post.id} className="!w-full !justify-start" variant="ghost" /></div>}</div></>}</div></div>
      {editing ? <div className="mt-3 space-y-2"><textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} className="w-full rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm" aria-label="Edit post" /><div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => { setEditing(false); setText(post.content); }}>Cancel</Button><Button size="sm" onClick={save}>Save</Button></div></div>
        : <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed">{long && !expanded ? `${post.content.slice(0, 280)}…` : post.content}{long && <button className="ml-1 text-sm font-semibold text-brand" onClick={() => setExpanded((x) => !x)}>{expanded ? 'Show less' : 'Read more'}</button>}</p>}
      {post.media?.length > 0 && <div className={clsx('mt-3 grid gap-2 overflow-hidden rounded-2xl', post.media.length === 1 ? 'grid-cols-1' : 'grid-cols-2')}>{post.media.map((p) => <img key={p} src={fileUrl(p)} alt="Post attachment" loading="lazy" className={clsx('w-full object-cover', post.media.length === 1 ? 'max-h-96' : 'h-44')} />)}</div>}
      <div className="mt-4 flex items-center gap-1 border-t border-line pt-2.5">
        <button onClick={like} aria-pressed={post.liked_by_me} className={clsx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition hover:bg-surface-2', post.liked_by_me ? 'text-bad' : 'text-muted')}><Heart size={18} className={post.liked_by_me ? 'fill-current' : ''} />{post.likes_count}</button>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className={clsx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold hover:bg-surface-2', open ? 'text-brand' : 'text-muted')}><MessageCircle size={18} />{post.comments_count}</button>
      </div>
      {open && <Comments post={post} onCount={(d) => onChange({ ...post, comments_count: post.comments_count + d })} />}
    </Card>
  );
}

export default function Community() {
  useDocumentTitle('Community');
  const { user } = useAuth();
  const [tab, setTab] = useState('all'); const [items, setItems] = useState([]); const [meta, setMeta] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState(null);
  const load = useCallback(async (page = 1) => {
    setLoading(true); setError(null);
    try { const r = await communityApi.posts.list({ page, limit: 8, author_id: tab === 'mine' ? user.id : '' }); setItems((x) => (page === 1 ? r.data : [...x, ...r.data])); setMeta(r.meta); } catch (e) { setError(e); } finally { setLoading(false); }
  }, [tab, user.id]);
  useEffect(() => { setItems([]); load(1); }, [load]);
  const upd = (p) => setItems((x) => x.map((i) => (i.id === p.id ? p : i)));
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Community" subtitle="Share updates, ask questions and connect with your campus." />
      <div className="space-y-4">
        <Composer onPosted={(p) => setItems((x) => [p, ...x])} />
        <Tabs value={tab} onChange={setTab} tabs={[{ value: 'all', label: 'Latest' }, { value: 'mine', label: 'My posts' }]} />
        {error ? <ErrorState error={error} onRetry={() => load(1)} /> : loading && !items.length ? <RowSkeleton n={3} /> : !items.length ? <EmptyState icon={MessagesSquare} title={tab === 'mine' ? 'You haven’t posted yet' : 'No posts yet'} message="Be the first to start a conversation." /> : (
          <>
            {items.map((p) => <PostCard key={p.id} post={p} onChange={upd} onRemove={(id) => setItems((x) => x.filter((i) => i.id !== id))} />)}
            {meta && meta.page < meta.totalPages && <div className="text-center"><Button variant="secondary" loading={loading} onClick={() => load(meta.page + 1)}>Load more</Button></div>}
          </>
        )}
      </div>
    </div>
  );
}
