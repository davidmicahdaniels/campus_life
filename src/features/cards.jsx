import { Link } from 'react-router-dom';
import { MapPin, CalendarDays, Check, Clock, Users, Building2, ShoppingBag, BedDouble, Store, UtensilsCrossed, Handshake, Star, Newspaper } from 'lucide-react';
import { Card, Badge, StatusBadge, PersonChip } from '../components/common/Card';
import Img from '../components/common/Img';
import { money, fmtDate, fmtTime, daysUntil, timeAgo, truncate, fmtDistance } from '../utils/format';
import { labelOf, LISTING_TYPES, CONDITIONS, ROOM_TYPES, OPPORTUNITY_TYPES, ANNOUNCEMENT_PRIORITY } from '../constants/enums';

/** Open, ruled list item: used where a bordered box would add nothing. */
const Row = ({ to, className = '', children }) => <Link to={to} className={`group block border-t border-line py-4 transition-colors hover:border-brand ${className}`}>{children}</Link>;

const typeTone = { sale: 'brand', rent: 'neutral', exchange: 'neutral' };

export function PriceTag({ price, type }) {
  if (price == null) return <span className="font-bold text-fg">Swap / Exchange</span>;
  return <span className="font-bold text-brand">{money(price)}{type === 'rent' && <span className="text-xs font-medium text-subtle"> / day</span>}</span>;
}

export function ListingCard({ item: l }) {
  return (
    <Card hover to={`/marketplace/${l.id}`} className="group overflow-hidden">
      <div className="relative"><Img path={l.images?.[0]} seed={l.id} icon={ShoppingBag} label={l.category} className="aspect-[3/2]" />
        <Badge tone={typeTone[l.listing_type]} className="absolute left-3 top-3 !bg-surface">{labelOf(LISTING_TYPES, l.listing_type)}</Badge>
        {l.status !== 'active' && <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-bold text-white">{l.status}</span>}
      </div>
      <div className="space-y-1.5 p-4">
        <PriceTag price={l.price} type={l.listing_type} />
        <h3 className="line-clamp-2 min-h-[2.5rem] font-semibold leading-snug">{l.title}</h3>
        <div className="flex items-center justify-between text-xs text-subtle"><span>{labelOf(CONDITIONS, l.condition)} · {l.category}</span><span>{timeAgo(l.created_at)}</span></div>
      </div>
    </Card>
  );
}

export function EventDateChip({ date, className = '' }) {
  const d = new Date(date);
  return <div className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center border border-line bg-surface text-center ${className}`}><span className="text-xs font-semibold leading-none text-brand">{d.toLocaleString(undefined, { month: 'short' })}</span><span className="mt-0.5 text-xl font-bold leading-tight">{d.getDate()}</span></div>;
}

/** Event card: dated header (photo, or a date panel when there is none), details, attendance footer. */
export function EventCard({ item: e }) {
  const start = new Date(e.start_date);
  const past = new Date(e.end_date) < new Date();
  const full = e.spots_left === 0;
  const few = e.spots_left != null && e.spots_left > 0 && e.spots_left <= 10;
  const pct = e.capacity ? Math.min(100, Math.round((e.registered_count / e.capacity) * 100)) : null;
  return (
    <Card hover to={`/events/${e.id}`} className={`group flex h-full flex-col overflow-hidden ${past ? 'opacity-75' : ''}`}>
      {e.image_path ? (
        <div className="relative">
          <Img path={e.image_path} seed={e.id} icon={CalendarDays} className="aspect-[16/9]" />
          <EventDateChip date={e.start_date} className="absolute left-3 top-3 rounded-md" />
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 bg-brand-soft px-5 py-4">
          <div className="flex items-baseline gap-2.5 text-brand">
            <span className="text-4xl font-bold leading-none">{start.getDate()}</span>
            <span className="text-sm font-semibold leading-tight">{start.toLocaleString(undefined, { month: 'short' })}<br /><span className="font-medium opacity-80">{start.toLocaleString(undefined, { weekday: 'short' })}</span></span>
          </div>
          <span className="text-sm font-semibold text-brand">{fmtTime(e.start_date)}</span>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {e.category && <Badge tone="brand">{e.category}</Badge>}
          {e.status !== 'published' && <StatusBadge status={e.status} />}
          {past && <Badge>Ended</Badge>}
        </div>
        <h3 className="line-clamp-2 text-lg font-semibold leading-snug group-hover:text-brand">{e.title}</h3>
        <ul className="space-y-1.5 text-sm text-muted">
          {e.image_path && <li className="flex items-center gap-2"><Clock size={15} className="shrink-0 text-subtle" />{fmtDate(e.start_date, { weekday: 'short', day: 'numeric', month: 'short' })} · {fmtTime(e.start_date)}</li>}
          <li className="flex items-center gap-2"><MapPin size={15} className="shrink-0 text-subtle" /><span className="truncate">{e.venue}</span></li>
        </ul>
        <div className="mt-auto border-t border-line pt-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-1.5 text-muted"><Users size={15} className="text-subtle" />{e.registered_count}{e.capacity ? ` / ${e.capacity}` : ''} going</span>
            {e.is_registered ? <Badge tone="ok" icon={Check}>Registered</Badge> : full ? <Badge tone="bad">Full</Badge> : few && !past ? <Badge tone="warn">{e.spots_left} left</Badge> : <span className="text-sm font-medium text-brand">{past ? 'View' : 'Details'}</span>}
          </div>
          <div className="mt-2.5 h-1 overflow-hidden rounded bg-surface-3" role="presentation">{pct != null && <div className={`h-full rounded ${pct >= 90 ? 'bg-warn' : 'bg-brand'}`} style={{ width: `${pct}%` }} />}</div>
        </div>
      </div>
    </Card>
  );
}

export function DeadlineBadge({ deadline }) {
  if (!deadline) return <Badge>Rolling</Badge>;
  const d = daysUntil(deadline);
  if (d < 0) return <Badge tone="bad">Closed</Badge>;
  if (d === 0) return <Badge tone="bad">Closes today</Badge>;
  return <Badge tone={d <= 7 ? 'warn' : 'ok'}>{d <= 7 ? `${d} day${d > 1 ? 's' : ''} left` : `Closes ${fmtDate(deadline, { day: 'numeric', month: 'short' })}`}</Badge>;
}

export function OpportunityCard({ item: o, compact }) {
  return (
    <Row to={`/opportunities/${o.id}`}>
      <div className="min-w-0">
        <div className="mb-1 flex flex-wrap items-center gap-1.5"><Badge tone="brand">{labelOf(OPPORTUNITY_TYPES, o.opportunity_type)}</Badge><DeadlineBadge deadline={o.deadline} /></div>
        <h3 className="font-semibold leading-snug group-hover:text-brand">{o.title}</h3>
        {o.organization && <p className="text-xs text-muted">{o.organization}{o.location ? ` · ${o.location}` : ''}</p>}
        {!compact && <p className="mt-1.5 line-clamp-2 text-sm text-muted">{truncate(o.description, 160)}</p>}
      </div>
    </Row>
  );
}

const PRIO = { urgent: 'bad', high: 'warn', normal: 'brand', low: 'neutral' };
export function NewsCard({ item: a }) {
  return (
    <Card hover to={`/announcements/${a.id}`} className="group flex flex-col overflow-hidden">
      <div className="relative"><Img path={a.image_path} seed={a.id} icon={Newspaper} className="aspect-[16/9]" />{a.status && a.status !== 'published' && <Badge tone={a.status === 'pending' ? 'warn' : 'bad'} className="absolute left-3 top-3">{a.status === 'pending' ? 'Waiting for approval' : 'Not published'}</Badge>}</div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 font-semibold leading-snug group-hover:text-brand">{a.title}</h3>
        <p className="line-clamp-3 text-sm text-muted">{truncate(a.content, 200)}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-xs text-subtle"><PersonChip person={a.author} link={false} size="sm" /><span className="shrink-0">{timeAgo(a.published_at)}</span></div>
      </div>
    </Card>
  );
}

export function AnnouncementCard({ item: a, to = `/announcements/${a.id}`, compact }) {
  return (
    <Row to={to}>
      <div className="mb-1.5 flex items-center gap-2"><Badge tone={PRIO[a.priority]}>{labelOf(ANNOUNCEMENT_PRIORITY, a.priority)}</Badge><span className="ml-auto text-xs text-subtle">{timeAgo(a.published_at)}</span></div>
      <h3 className="font-semibold leading-snug group-hover:text-brand">{a.title}</h3>
      {!compact && <p className="mt-1 line-clamp-2 text-sm text-muted">{truncate(a.content, 180)}</p>}
    </Row>
  );
}

export function ServiceCard({ item: s }) {
  return (
    <Row to={`/services/${s.id}`} className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3"><Badge>{s.category}</Badge>{s.status !== 'active' && <StatusBadge status={s.status} />}<p className="ml-auto font-bold text-brand">{s.price != null ? money(s.price) : 'Negotiable'}</p></div>
      <div><h3 className="line-clamp-2 font-semibold leading-snug group-hover:text-brand">{s.title}</h3><p className="mt-1 line-clamp-2 text-sm text-muted">{s.description}</p></div>
      <div className="mt-auto"><PersonChip person={s.provider} link={false} size="sm" /></div>
    </Row>
  );
}

export function AccommodationCard({ item: a }) {
  return (
    <Card hover to={`/accommodation/${a.id}`} className="group overflow-hidden">
      <div className="relative"><Img path={a.images?.[0]} seed={a.id} icon={Building2} label={labelOf(ROOM_TYPES, a.room_type)} className="aspect-[3/2]" />
        <Badge tone={a.available_rooms > 0 ? 'ok' : 'bad'} className="absolute left-3 top-3">{a.available_rooms > 0 ? `${a.available_rooms} available` : 'Full'}</Badge>
      </div>
      <div className="space-y-1.5 p-4">
        <p className="font-bold text-brand">{money(a.rent)}<span className="text-xs font-medium text-subtle"> / year</span></p>
        <h3 className="line-clamp-1 font-semibold">{a.title}</h3>
        <p className="flex items-center gap-1 truncate text-xs text-muted"><MapPin size={13} className="shrink-0" />{a.address}</p>
        <div className="flex items-center justify-between text-xs text-subtle"><span className="flex items-center gap-1"><BedDouble size={13} />{labelOf(ROOM_TYPES, a.room_type)}</span>{a.distance_km != null && <span>{fmtDistance(a.distance_km)} away</span>}</div>
      </div>
    </Card>
  );
}

export function FoodVendorCard({ item: v }) {
  return (
    <Card hover to={`/food-vendors/${v.id}`} className="group overflow-hidden">
      <div className="relative"><Img path={v.image_path} seed={v.id} icon={UtensilsCrossed} label={v.category} className="aspect-[16/9]" />
        <Badge tone={v.is_open_now ? 'ok' : 'neutral'} className="absolute left-3 top-3">{v.is_open_now ? '● Open now' : 'Closed'}</Badge></div>
      <div className="space-y-1.5 p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-semibold leading-snug">{v.business_name}</h3><span className="shrink-0 text-xs font-semibold text-subtle">{v.price_range}</span></div>
        <p className="line-clamp-2 text-sm text-muted">{v.description}</p>
        <p className="flex items-center gap-1 text-xs text-subtle"><MapPin size={13} className="shrink-0" /><span className="truncate">{v.location}</span>{v.distance_km != null && <span className="ml-auto shrink-0">{fmtDistance(v.distance_km)}</span>}</p></div>
    </Card>
  );
}

export function GroupCard({ item: g }) {
  return (
    <Row to={`/study-groups/${g.id}`} className="flex flex-col gap-3">
      <div className="flex items-center gap-3"><div className="min-w-0"><h3 className="truncate font-semibold group-hover:text-brand">{g.name}</h3><p className="text-xs text-muted">{g.subject}</p></div><StatusBadge status={g.status} className="ml-auto" /></div>
      <p className="line-clamp-2 text-sm text-muted">{g.description}</p>
      <div className="mt-auto flex items-center justify-between text-xs text-subtle"><span className="flex items-center gap-1"><Users size={13} />{g.max_members ? `${g.members_count}/${g.max_members}` : g.members_count} members</span>{g.my_membership ? <Badge tone="ok">Joined</Badge> : g.schedule && <span className="truncate">{g.schedule}</span>}</div>
    </Row>
  );
}

export function OrgCard({ item: o }) {
  return (
    <Row to={`/organizations/${o.id}`} className="flex flex-col gap-3">
      <div className="flex items-center gap-3"><Img path={o.logo_path} seed={o.id} icon={Handshake} className="h-12 w-12 shrink-0 rounded-md" /><div className="min-w-0"><h3 className="truncate font-semibold group-hover:text-brand">{o.name}</h3>{o.category && <p className="text-xs text-muted">{o.category}</p>}</div></div>
      <p className="line-clamp-2 text-sm text-muted">{o.description}</p>
      <div className="mt-auto flex items-center justify-between text-xs text-subtle"><span className="flex items-center gap-1"><Users size={13} />{o.members_count} members</span>{o.my_membership && <Badge tone={o.my_membership.role === 'admin' ? 'brand' : 'ok'}>{o.my_membership.role === 'admin' ? 'You manage' : 'Member'}</Badge>}</div>
    </Row>
  );
}

export function BusinessCard({ item: v }) {
  return (
    <Row to={`/businesses/${v.id}`} className="flex flex-col gap-3">
      <div className="flex items-center gap-3"><Img path={v.logo_path} seed={v.id} icon={Store} className="h-12 w-12 shrink-0 rounded-md" /><div className="min-w-0"><h3 className="truncate font-semibold group-hover:text-brand">{v.business_name}</h3><p className="text-xs text-muted">{v.category}</p></div>{v.verification_status === 'verified' && <Badge tone="info" icon={Star} className="ml-auto">Verified</Badge>}</div>
      <p className="line-clamp-2 text-sm text-muted">{v.description}</p>
      <p className="mt-auto flex items-center gap-1 text-xs text-subtle"><MapPin size={13} className="shrink-0" /><span className="truncate">{v.location}</span></p>
    </Row>
  );
}
