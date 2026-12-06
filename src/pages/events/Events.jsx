import { CONFIG } from '../../constants/config';
import { CalendarDays } from 'lucide-react';
import CrudPage from '../../features/CrudPage';
import { EventCard } from '../../features/cards';
import ResourceList from '../../components/common/ResourceList';
import { eventsApi } from '../../services/api';
import { eventFields } from './eventForm';
import { EVENT_CATEGORIES } from '../../constants/enums';
import { policy } from '../../constants/policy';
import { useAuth } from '../../context/AuthContext';

const GRID = 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3';
function MyRegistrations({ params, setParams, refreshKey }) {
  return <ResourceList fetcher={(q) => eventsApi.myRegistrations(q)} params={params} setParams={setParams} gridClass={GRID} refreshKey={refreshKey} hasFilters={false} limit={12}
    renderItem={(r) => <EventCard key={r.id} item={{ ...r.event, is_registered: true }} />} empty={{ icon: CalendarDays, title: 'No registrations yet', message: 'Events you register for will appear here.' }} />;
}
function Organizing({ params, setParams, refreshKey }) {
  const { user } = useAuth();
  return <ResourceList fetcher={async (q) => { if (CONFIG.useMockApi) return eventsApi.list({ ...q, owner_id: user.id, when: 'all' }); const r = await eventsApi.list({ when: 'all', limit: 100 }); const mine = (r.data || []).filter((e) => e.organizer?.id === user.id); return { ...r, data: mine, meta: { page: 1, limit: mine.length || 1, total: mine.length, totalPages: 1 } }; }} params={params} setParams={setParams} gridClass={GRID} refreshKey={refreshKey} hasFilters={false} limit={12}
    renderItem={(e) => <EventCard key={e.id} item={e} />} empty={{ icon: CalendarDays, title: 'You\'re not organizing any events', message: 'Create an event and manage registrations here.' }} />;
}

export default function Events() {
  return (
    <CrudPage title="Events" subtitle="Discover what's happening on campus and register in one tap." icon={CalendarDays} api={eventsApi} card={EventCard} fields={eventFields} gridClass={GRID}
      createLabel="Create event" canCreate={policy.canCreateEvent} createdMsg="Event created!" searchPlaceholder="Search events, venues…"
      toInitial={() => ({ status: 'published' })}
      tabs={[{ value: 'registered', label: 'My registrations', render: (p) => <MyRegistrations {...p} /> }, { value: 'organizing', label: 'Organizing', render: (p) => <Organizing {...p} /> }]}
      filters={[{ name: 'when', label: 'When', noAll: true, default: 'upcoming', options: [{ value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past events' }, { value: 'all', label: 'All events' }] }, { name: 'category', label: 'Category', options: EVENT_CATEGORIES }, { name: 'from', label: 'From date', type: 'date' }]} />
  );
}
