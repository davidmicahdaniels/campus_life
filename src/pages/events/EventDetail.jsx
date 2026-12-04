import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { CalendarDays, MapPin, Clock, Users, CalendarPlus, Download, CheckCircle2, Ticket } from 'lucide-react';
import { Card, Badge, StatusBadge, PersonChip } from '../../components/common/Card';
import { ErrorState, KV } from '../../components/common/Feedback';
import { ReportButton, BackLink, MessageButton } from '../../components/common/Misc';
import { SearchInput } from '../../components/forms/Fields';
import { PageSkeleton, RowSkeleton } from '../../components/loaders/Skeletons';
import Pagination from '../../components/common/Pagination';
import Button from '../../components/common/Button';
import Img from '../../components/common/Img';
import { EventDateChip } from '../../features/cards';
import { OwnerPanel, ShareButton } from '../../features/detail';
import { eventsApi } from '../../services/api';
import { useApi, useDebounce, useDocumentTitle } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { eventFields } from './eventForm';
import { fmtDateTime, fmtDate, downloadCsv } from '../../utils/format';

function Registrations({ eventId, count }) {
  const [q, setQ] = useState(''); const dq = useDebounce(q); const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useApi(() => eventsApi.registrations(eventId, { q: dq, page, limit: 10 }), [eventId, dq, page, count]);
  const exportAll = async () => { const r = await eventsApi.registrations(eventId, { limit: 100 }); downloadCsv('registrations.csv', r.data.map((x) => ({ name: x.student.full_name, email: x.student.email, phone: x.student.phone, department: x.student.department, registered_at: x.created_at }))); };
  return (
    <Card className="p-5"><div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><h3 className="text-lg font-bold">Registrations <span className="text-subtle">({meta?.total ?? count})</span></h3><div className="flex gap-2"><SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search attendees" className="w-full sm:w-56" /><Button variant="secondary" icon={Download} onClick={exportAll}>CSV</Button></div></div>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <RowSkeleton n={3} /> : !data?.length ? <p className="py-6 text-center text-sm text-muted">No registrations yet.</p> : (
        <div className="divide-y divide-line">{data.map((r) => <div key={r.id} className="flex items-center justify-between gap-3 py-3"><PersonChip person={r.student} sub={r.student.email} size="sm" /><div className="flex items-center gap-2"><span className="hidden text-xs text-subtle sm:block">{fmtDate(r.created_at)}</span><MessageButton userId={r.student.id} label="" variant="ghost" size="sm" /></div></div>)}</div>)}
      <Pagination meta={meta} onPage={setPage} className="mt-4" />
    </Card>
  );
}

function icsFor(e) {
  const f = (d) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Campus Life//EN', 'BEGIN:VEVENT', `UID:${e.id}@campuslife`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(e.start_date)}`, `DTEND:${f(e.end_date)}`, `SUMMARY:${e.title}`, `LOCATION:${e.venue}`, `DESCRIPTION:${e.description.replace(/\n/g, '\\n').slice(0, 300)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); a.download = `${e.title.replace(/\W+/g, '-')}.ics`; a.click();
}

export default function EventDetail() {
  const { id } = useParams(); const { user, isAdmin, isVerified } = useAuth(); const toast = useToast();
  const { data: e, loading, error, reload, setData } = useApi(() => eventsApi.get(id), [id]);
  const [busy, setBusy] = useState(false);
  useDocumentTitle(e?.title);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !e) return <PageSkeleton />;
  const organizer = e.organizer_id === user.id; const manage = organizer || isAdmin;
  const ended = new Date(e.end_date) < new Date(); const full = e.capacity && e.spots_left === 0;
  const pct = e.capacity ? Math.min(100, Math.round((e.registered_count / e.capacity) * 100)) : null;

  async function toggle() {
    setBusy(true);
    try {
      const r = e.is_registered ? await eventsApi.cancelRegistration(e.id) : await eventsApi.register(e.id);
      toast.success(r.message); await reload({ silent: true });
    } catch (er) { toast.error(er.message); } finally { setBusy(false); }
  }
  const cta = ended ? <Button size="lg" className="w-full" disabled>Event ended</Button> : e.status !== 'published' ? <Button size="lg" className="w-full" disabled>Registration closed</Button>
    : e.is_registered ? <Button size="lg" variant="soft" className="w-full" icon={CheckCircle2} loading={busy} onClick={toggle}>Registered · Cancel</Button>
    : full ? <Button size="lg" className="w-full" disabled>Event is full</Button> : <Button size="lg" className="w-full" icon={Ticket} loading={busy} onClick={toggle} disabled={!isVerified && !manage}>Register for free</Button>;

  return (
    <>
      <BackLink to="/events">Events</BackLink>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="relative overflow-hidden rounded-3xl"><Img path={e.image_path} seed={e.id} icon={CalendarDays} label={e.category} className="aspect-[16/8]" /><EventDateChip date={e.start_date} className="absolute left-4 top-4 !h-16 !w-16" />
            <div className="absolute right-4 top-4 flex gap-2">{e.status !== 'published' && <StatusBadge status={e.status} />}{ended && <Badge>Ended</Badge>}</div></div>
          <Card className="p-5 sm:p-7">
            {e.category && <Badge tone="accent">{e.category}</Badge>}
            <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{e.title}</h1>
            <div className="mt-4 grid gap-x-6 sm:grid-cols-2"><KV icon={Clock} label="Starts">{fmtDateTime(e.start_date)}</KV><KV icon={Clock} label="Ends">{fmtDateTime(e.end_date)}</KV><KV icon={MapPin} label="Venue">{e.venue}</KV><KV icon={Users} label="Going">{e.registered_count}{e.capacity ? ` of ${e.capacity}` : ''} students</KV></div>
            <h2 className="mb-2 mt-5 text-lg font-bold">About this event</h2><p className="whitespace-pre-line leading-relaxed text-muted">{e.description}</p>
          </Card>
          {manage && <Registrations eventId={e.id} count={e.registered_count} />}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:h-fit">
          <Card className="space-y-4 p-5">
            {cta}
            {!isVerified && !manage && !ended && <p className="text-center text-xs text-warn">Verify your student status to register.</p>}
            {pct !== null && <div><div className="mb-1.5 flex justify-between text-xs font-medium"><span>{e.registered_count} registered</span><span className="text-subtle">{e.spots_left} spots left</span></div><div className="h-2 overflow-hidden rounded-full bg-surface-3"><div className={`h-full rounded-full ${pct > 85 ? 'bg-bad' : 'bg-brand'}`} style={{ width: `${pct}%` }} /></div></div>}
            <div className="flex items-center justify-between border-t border-line pt-3"><Button variant="ghost" size="sm" icon={CalendarPlus} onClick={() => icsFor(e)}>Add to calendar</Button><ShareButton title={e.title} /></div>
          </Card>
          <Card className="p-5"><p className="mb-3 text-xs font-bold uppercase tracking-wide text-subtle">Organizer</p><PersonChip person={e.organizer} size="lg" />{!organizer && <div className="mt-4 flex gap-2"><MessageButton userId={e.organizer_id} label="Contact" variant="secondary" className="flex-1" /><ReportButton contentType="event" contentId={e.id} variant="ghost" /></div>}</Card>
          {manage && <OwnerPanel noun="event" fields={eventFields} initial={e} redirect="/events" title="Manage event" onSave={async (v) => { const r = await eventsApi.update(e.id, v); setData((d) => ({ ...d, ...r.data })); reload({ silent: true }); return r; }} onDelete={() => eventsApi.remove(e.id)} />}
        </aside>
      </div>
    </>
  );
}
