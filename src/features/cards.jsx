import { MapPin, CalendarDays, Clock, Users, Building2, ShoppingBag, Wrench, Award, Megaphone, BedDouble, Store, UtensilsCrossed, GraduationCap, Handshake, Star } from 'lucide-react';
import { Card, Badge, StatusBadge, PersonChip } from '../components/common/Card';
import Img from '../components/common/Img';
import { money, fmtDate, fmtTime, daysUntil, timeAgo, truncate, fmtDistance } from '../utils/format';
import { labelOf, LISTING_TYPES, CONDITIONS, ROOM_TYPES, OPPORTUNITY_TYPES, ANNOUNCEMENT_PRIORITY } from '../constants/enums';

const typeTone = { sale: 'brand', rent: 'info', exchange: 'accent' };

export function PriceTag({ price, type }) {
  if (price == null) return <span className="font-bold text-accent">Swap / Exchange</span>;
  return <span className="font-bold text-brand">{money(price)}{type === 'rent' && <span className="text-xs font-medium text-subtle"> / day</span>}</span>;
}

export function ListingCard({ item: l }) {
  return (
    <Card hover to={`/marketplace/${l.id}`} className="group overflow-hidden">
      <div className="relative"><Img path={l.images?.[0]} seed={l.id} icon={ShoppingBag} label={l.category} className="aspect-[4/3]" imgClass="transition duration-300 group-hover:scale-105" />
        <Badge tone={typeTone[l.listing_type]} className="absolute left-3 top-3 !bg-surface/95 shadow">{labelOf(LISTING_TYPES, l.listing_type)}</Badge>
        {l.status !== 'active' && <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-bold uppercase tracking-widest text-white">{l.status}</span>}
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
  return <div className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-surface text-center shadow ${className}`}><span className="text-[10px] font-bold uppercase leading-none tracking-wider text-accent">{d.toLocaleString(undefined, { month: 'short' })}</span><span className="text-xl font-extrabold leading-tight">{d.getDate()}</span></div>;
}

export function EventCard({ item: e }) {
  const past = new Date(e.end_date) < new Date();
  return (
    <Card hover to={`/events/${e.id}`} className="group overflow-hidden">
      <div className="relative"><Img path={e.image_path} seed={e.id} icon={CalendarDays} label={e.category} className="aspect-[16/9]" imgClass="transition duration-300 group-hover:scale-105" />
        <EventDateChip date={e.start_date} className="absolute left-3 top-3" />
        <div className="absolute right-3 top-3 flex gap-1.5">{e.status !== 'published' && <StatusBadge status={e.status} className="shadow" />}{past && <Badge className="shadow">Ended</Badge>}{e.is_registered && <Badge tone="ok" className="shadow">Registered</Badge>}</div>
      </div>
      <div className="space-y-2 p-4">
        <h3 className="line-clamp-2 font-semibold leading-snug">{e.title}</h3>
        <p className="flex items-center gap-1.5 text-xs text-muted"><Clock size={14} />{fmtDate(e.start_date, { weekday: 'short', day: 'numeric', month: 'short' })} · {fmtTime(e.start_date)}</p>
        <p className="flex items-center gap-1.5 truncate text-xs text-muted"><MapPin size={14} className="shrink-0" />{e.venue}</p>
        <div className="flex items-center justify-between pt-1 text-xs"><span className="flex items-center gap-1 text-subtle"><Users size={13} />{e.registered_count}{e.capacity ? ` / ${e.capacity}` : ''} going</span>{e.spots_left !== null && e.spots_left !== undefined && e.spots_left <= 10 && !past && <Badge tone={e.spots_left === 0 ? 'bad' : 'warn'}>{e.spots_left === 0 ? 'Full' : `${e.spots_left} left`}</Badge>}</div>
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
    <Card hover to={`/opportunities/${o.id}`} className="flex gap-4 p-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Award size={24} /></span>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-1.5"><Badge tone="brand">{labelOf(OPPORTUNITY_TYPES, o.opportunity_type)}</Badge><DeadlineBadge deadline={o.deadline} /></div>
        <h3 className="font-semibold leading-snug">{o.title}</h3>
        {o.organization && <p className="text-xs text-muted">{o.organization}{o.location ? ` · ${o.location}` : ''}</p>}
        {!compact && <p className="mt-1.5 line-clamp-2 text-sm text-muted">{truncate(o.description, 160)}</p>}
      </div>
    </Card>
  );
}

const PRIO = { urgent: 'bad', high: 'warn', normal: 'brand', low: 'neutral' };
export function AnnouncementCard({ item: a, to = `/announcements/${a.id}`, compact }) {
  return (
    <Card hover to={to} className="p-4">
      <div className="mb-1.5 flex items-center gap-2"><Megaphone size={15} className="text-subtle" /><Badge tone={PRIO[a.priority]}>{labelOf(ANNOUNCEMENT_PRIORITY, a.priority)}</Badge><span className="ml-auto text-xs text-subtle">{timeAgo(a.published_at)}</span></div>
      <h3 className="font-semibold leading-snug">{a.title}</h3>
      {!compact && <p className="mt-1 line-clamp-2 text-sm text-muted">{truncate(a.content, 180)}</p>}
    </Card>
  );
}

export function ServiceCard({ item: s }) {
  return (
    <Card hover to={`/services/${s.id}`} className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Wrench size={22} /></span>{s.status !== 'active' && <StatusBadge status={s.status} />}<div className="ml-auto text-right"><p className="font-bold text-brand">{s.price != null ? money(s.price) : 'Negotiable'}</p></div></div>
      <div><Badge>{s.category}</Badge><h3 className="mt-2 line-clamp-2 font-semibold leading-snug">{s.title}</h3><p className="mt-1 line-clamp-2 text-sm text-muted">{s.description}</p></div>
      <div className="mt-auto border-t border-line pt-3"><PersonChip person={s.provider} link={false} size="sm" /></div>
    </Card>
  );
}

export function AccommodationCard({ item: a }) {
  return (
    <Card hover to={`/accommodation/${a.id}`} className="group overflow-hidden">
      <div className="relative"><Img path={a.images?.[0]} seed={a.id} icon={Building2} label={labelOf(ROOM_TYPES, a.room_type)} className="aspect-[4/3]" imgClass="transition duration-300 group-hover:scale-105" />
        <Badge tone={a.available_rooms > 0 ? 'ok' : 'bad'} className="absolute left-3 top-3 shadow">{a.available_rooms > 0 ? `${a.available_rooms} available` : 'Full'}</Badge>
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
      <div className="relative"><Img path={v.image_path} seed={v.id} icon={UtensilsCrossed} label={v.category} className="aspect-[16/9]" imgClass="transition duration-300 group-hover:scale-105" />
        <Badge tone={v.is_open_now ? 'ok' : 'neutral'} className="absolute left-3 top-3 shadow">{v.is_open_now ? '● Open now' : 'Closed'}</Badge></div>
      <div className="space-y-1.5 p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-semibold leading-snug">{v.business_name}</h3><span className="shrink-0 text-xs font-semibold text-subtle">{v.price_range}</span></div>
        <p className="line-clamp-2 text-sm text-muted">{v.description}</p>
        <p className="flex items-center gap-1 text-xs text-subtle"><MapPin size={13} className="shrink-0" /><span className="truncate">{v.location}</span>{v.distance_km != null && <span className="ml-auto shrink-0">{fmtDistance(v.distance_km)}</span>}</p></div>
    </Card>
  );
}

export function GroupCard({ item: g }) {
  return (
    <Card hover to={`/study-groups/${g.id}`} className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ok-soft text-ok"><GraduationCap size={22} /></span><div className="min-w-0"><h3 className="truncate font-semibold">{g.name}</h3><p className="text-xs text-muted">{g.subject}</p></div><StatusBadge status={g.status} className="ml-auto" /></div>
      <p className="line-clamp-2 text-sm text-muted">{g.description}</p>
      <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-xs text-subtle"><span className="flex items-center gap-1"><Users size={13} />{g.members_count}/{g.max_members} members</span>{g.my_membership ? <Badge tone="ok">Joined</Badge> : g.schedule && <span className="truncate">{g.schedule}</span>}</div>
    </Card>
  );
}

export function OrgCard({ item: o }) {
  return (
    <Card hover to={`/organizations/${o.id}`} className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3"><Img path={o.logo_path} seed={o.id} icon={Handshake} className="h-12 w-12 shrink-0 rounded-xl" /><div className="min-w-0"><h3 className="truncate font-semibold">{o.name}</h3>{o.category && <p className="text-xs text-muted">{o.category}</p>}</div></div>
      <p className="line-clamp-2 text-sm text-muted">{o.description}</p>
      <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-xs text-subtle"><span className="flex items-center gap-1"><Users size={13} />{o.members_count} members</span>{o.my_membership && <Badge tone={o.my_membership.role === 'admin' ? 'accent' : 'ok'}>{o.my_membership.role === 'admin' ? 'You manage' : 'Member'}</Badge>}</div>
    </Card>
  );
}

export function BusinessCard({ item: v }) {
  return (
    <Card hover to={`/businesses/${v.id}`} className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3"><Img path={v.logo_path} seed={v.id} icon={Store} className="h-12 w-12 shrink-0 rounded-xl" /><div className="min-w-0"><h3 className="truncate font-semibold">{v.business_name}</h3><p className="text-xs text-muted">{v.category}</p></div>{v.verification_status === 'verified' && <Badge tone="info" icon={Star} className="ml-auto">Verified</Badge>}</div>
      <p className="line-clamp-2 text-sm text-muted">{v.description}</p>
      <p className="mt-auto flex items-center gap-1 border-t border-line pt-3 text-xs text-subtle"><MapPin size={13} className="shrink-0" /><span className="truncate">{v.location}</span></p>
    </Card>
  );
}
