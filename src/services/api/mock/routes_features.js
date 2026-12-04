import { db, uid, now, save } from './db';
import { route } from './router';
import { fail, res, created, list, validateBody, byNewest, matches, rolesOf, person, profileById, verificationStatusOf, notify, find, ownerOrAdmin } from './helpers';
import { distanceKm } from '../../../utils/format';
import { policy } from '../../../constants/policy';

const userCtx = (me) => ({ roles: rolesOf(me.id), verification_status: verificationStatusOf(me.id) });
const can = (me, fn, msg) => { if (!fn(userCtx(me))) fail(403, msg); };
const partial = (schema) => Object.fromEntries(Object.entries(schema).map(([k, v]) => [k, { ...v, required: false }]));
const imagePaths = (bucket) => (arr, field = 'images') => {
  if (!arr) return;
  if (arr.length > 6) fail(422, 'Validation failed', [{ field, message: 'You can upload at most 6 images' }]);
  arr.forEach((p) => { if (typeof p !== 'string' || !p.startsWith(`${bucket}/`)) fail(422, 'Validation failed', [{ field, message: 'One or more image paths are invalid' }]); });
};
const mineOnly = (rows, key, me) => rows.filter((r) => r[key] === me.id);

/**
 * Standard owned-resource CRUD. `view` shapes a row; `visible` are the public statuses (others only owner/admin).
 */
function crud({ base, table, ownerKey, schema, visible, view, filter, sort, canCreate, createMsg, defaults = () => ({}), mine = true, beforeSave, afterCreate, onDelete, canEdit, title = 'Resource' }) {
  const isVisible = (ctx, r) => visible.includes(r.status) || r[ownerKey] === ctx.me.id || ctx.roles.includes('admin');
  route('GET', base, (ctx) => {
    const rows = db[table].filter((r) => (visible.includes(r.status) || (ctx.query.owner_id === ctx.me.id && r[ownerKey] === ctx.me.id)) && (!ctx.query.owner_id || r[ownerKey] === ctx.query.owner_id) && (filter ? filter(r, ctx.query, ctx) : true));
    return list((sort ? sort(rows, ctx.query) : rows.sort(byNewest())).map((r) => view(r, ctx, false)), ctx.query);
  });
  if (mine) route('GET', `${base}/mine`, (ctx) => list(mineOnly(db[table], ownerKey, ctx.me).sort(byNewest()).map((r) => view(r, ctx, false)), ctx.query));
  route('GET', `${base}/:id`, (ctx) => { const r = find(table, ctx.params.id, title); if (!isVisible(ctx, r)) fail(404, `${title} not found`); return res(view(r, ctx, true)); });
  route('POST', base, (ctx) => {
    if (canCreate) can(ctx.me, canCreate, `You do not have permission to create this ${title.toLowerCase()}`);
    const d = validateBody(ctx.body, schema);
    beforeSave?.(d, ctx, null);
    const row = { id: uid(), [ownerKey]: ctx.me.id, university_id: ctx.me.university_id, ...defaults(ctx), ...d, created_at: now(), updated_at: now() };
    db[table].push(row);
    afterCreate?.(row, ctx);
    save();
    return created(view(row, ctx, true), createMsg || `${title} created successfully`);
  });
  route('PATCH', `${base}/:id`, (ctx) => {
    const r = find(table, ctx.params.id, title);
    if (canEdit) { if (!canEdit(ctx, r)) fail(403, `You do not manage this ${title.toLowerCase()}`); } else ownerOrAdmin(ctx, r[ownerKey]);
    const d = validateBody(ctx.body, partial(schema));
    beforeSave?.(d, ctx, r);
    Object.assign(r, d, { updated_at: now() }); save();
    return res(view(r, ctx, true), { message: `${title} updated successfully` });
  });
  route('DELETE', `${base}/:id`, (ctx) => {
    const r = find(table, ctx.params.id, title); ownerOrAdmin(ctx, r[ownerKey]);
    onDelete?.(r);
    db[table] = db[table].filter((x) => x.id !== r.id); save();
    return res(null, { message: `${title} deleted successfully` });
  });
}
const priceRule = { type: 'number', min: 0, max: 1e9 };
const cmpPrice = (a, b) => (a.price ?? 0) - (b.price ?? 0);

/* ------------------------------- Marketplace ------------------------------- */
crud({
  base: '/marketplace', table: 'marketplace_listings', ownerKey: 'seller_id', title: 'Listing', createMsg: 'Listing created successfully', visible: ['active', 'sold', 'rented', 'exchanged'],
  schema: { title: { required: true, min: 3, max: 120 }, description: { required: true, min: 10, max: 3000 }, category: { required: true }, listing_type: { required: true, in: ['sale', 'rent', 'exchange'], label: 'Listing type' }, price: priceRule, condition: { required: true, in: ['new', 'like_new', 'used', 'fair'] }, images: { type: 'array' } },
  defaults: () => ({ status: 'active', images: [] }),
  beforeSave: (d, ctx, existing) => {
    imagePaths('marketplace-images')(d.images);
    const type = d.listing_type || existing?.listing_type;
    if ((type === 'sale' || type === 'rent') && (d.price === undefined ? existing?.price : d.price) == null) fail(422, 'Validation failed', [{ field: 'price', message: 'Price is required for sale and rent listings' }]);
    if (type === 'exchange' && d.listing_type) d.price = d.price ?? null;
  },
  view: (r, ctx, detail) => ({ ...r, seller: person(r.seller_id), ...(detail ? { seller_since: profileById(r.seller_id)?.created_at, seller_listings: db.marketplace_listings.filter((x) => x.seller_id === r.seller_id && x.status === 'active').length } : {}) }),
  filter: (r, q) => matches(`${r.title} ${r.description}`, q.q) && (!q.category || r.category === q.category) && (!q.listing_type || r.listing_type === q.listing_type) && (!q.condition || r.condition === q.condition)
    && (!q.min_price || (r.price ?? 0) >= +q.min_price) && (!q.max_price || (r.price ?? 0) <= +q.max_price) && (!q.status || r.status === q.status),
  sort: (rows, q) => (q.sort === 'price_asc' ? rows.sort(cmpPrice) : q.sort === 'price_desc' ? rows.sort((a, b) => cmpPrice(b, a)) : q.sort === 'oldest' ? rows.sort((a, b) => byNewest()(b, a)) : rows.sort(byNewest())),
});
route('PATCH', '/marketplace/:id/status', ({ me, params, body, roles }) => {
  const r = find('marketplace_listings', params.id, 'Listing'); ownerOrAdmin({ me, roles }, r.seller_id);
  const d = validateBody(body, { status: { required: true, in: ['active', 'sold', 'rented', 'exchanged', 'hidden'] } });
  if (r.status === 'hidden' && r.moderated) fail(403, 'This listing was hidden by a moderator');
  r.status = d.status; r.updated_at = now(); save();
  return res({ ...r, seller: person(r.seller_id) }, { message: 'Listing status updated' });
});

/* ------------------------------- Events ------------------------------- */
const regCount = (id) => db.event_registrations.filter((r) => r.event_id === id && r.registration_status === 'registered').length;
const eventView = (e, ctx, detail) => {
  const count = regCount(e.id);
  const mine = db.event_registrations.find((r) => r.event_id === e.id && r.student_id === ctx.me.id && r.registration_status === 'registered');
  return { ...e, organizer: person(e.organizer_id), registered_count: count, spots_left: e.capacity ? Math.max(0, e.capacity - count) : null, is_registered: !!mine, ...(detail ? { registration_open: e.status === 'published' && new Date(e.end_date) > new Date() && (!e.capacity || count < e.capacity) } : {}) };
};
crud({
  base: '/events', table: 'events', ownerKey: 'organizer_id', title: 'Event', mine: false, createMsg: 'Event created successfully', visible: ['published', 'cancelled'],
  canCreate: policy.canCreateEvent,
  schema: { title: { required: true, min: 3, max: 140 }, description: { required: true, min: 10, max: 4000 }, venue: { required: true, max: 160 }, category: {}, start_date: { required: true, type: 'date', label: 'Start date' }, end_date: { required: true, type: 'date', label: 'End date' }, capacity: { type: 'number', min: 1, max: 100000 }, status: { in: ['published', 'draft', 'cancelled'] }, image_path: {} },
  defaults: () => ({ status: 'published' }),
  beforeSave: (d, ctx, ex) => {
    const s = d.start_date ?? ex?.start_date, e = d.end_date ?? ex?.end_date;
    if (s && e && new Date(e) <= new Date(s)) fail(422, 'Validation failed', [{ field: 'end_date', message: 'End date must be after the start date' }]);
    if (d.capacity && ex && d.capacity < regCount(ex.id)) fail(422, 'Validation failed', [{ field: 'capacity', message: `Capacity cannot be lower than current registrations (${regCount(ex.id)})` }]);
    if (d.image_path && !d.image_path.startsWith('event-images/')) fail(422, 'Validation failed', [{ field: 'image_path', message: 'Invalid image path' }]);
  },
  view: eventView,
  filter: (e, q) => matches(`${e.title} ${e.description} ${e.venue}`, q.q) && (!q.category || e.category === q.category)
    && (q.when === 'past' ? new Date(e.end_date) < new Date() : q.when === 'all' ? true : new Date(e.end_date) >= new Date()) && (!q.from || new Date(e.start_date) >= new Date(q.from)) && (!q.to || new Date(e.start_date) <= new Date(q.to)),
  sort: (rows, q) => rows.sort((a, b) => (q.when === 'past' ? new Date(b.start_date) - new Date(a.start_date) : new Date(a.start_date) - new Date(b.start_date))),
  onDelete: (e) => { db.event_registrations.filter((r) => r.event_id === e.id && r.registration_status === 'registered').forEach((r) => notify(r.student_id, 'event', 'Event cancelled', `"${e.title}" has been removed by the organizer.`, e.id, 'event')); db.event_registrations = db.event_registrations.filter((r) => r.event_id !== e.id); },
});
// organizers may also see their own drafts through the list when asking for owner_id; detail already handled by crud().
route('GET', '/events/my-registrations', ({ me, query }) => {
  const rows = db.event_registrations.filter((r) => r.student_id === me.id && r.registration_status === 'registered').map((r) => ({ ...r, event: db.events.find((e) => e.id === r.event_id) })).filter((r) => r.event);
  return list(rows.sort((a, b) => new Date(a.event.start_date) - new Date(b.event.start_date)).map((r) => ({ ...r, event: eventView(r.event, { me }, false) })), query);
});
route('POST', '/events/:id/register', ({ me, params }) => {
  // single synchronous block == transaction
  const e = find('events', params.id, 'Event');
  if (e.status !== 'published') fail(409, 'Registration is closed for this event');
  if (new Date(e.end_date) < new Date()) fail(409, 'This event has already ended');
  const existing = db.event_registrations.find((r) => r.event_id === e.id && r.student_id === me.id);
  if (existing?.registration_status === 'registered') fail(409, 'You are already registered for this event');
  if (e.capacity && regCount(e.id) >= e.capacity) fail(409, 'This event is full');
  let reg = existing;
  if (reg) Object.assign(reg, { registration_status: 'registered', created_at: now() });
  else { reg = { id: uid(), event_id: e.id, student_id: me.id, registration_status: 'registered', created_at: now() }; db.event_registrations.push(reg); }
  notify(me.id, 'event', 'You’re registered!', `See you at "${e.title}".`, e.id, 'event');
  if (e.organizer_id !== me.id) notify(e.organizer_id, 'event', 'New registration', `${me.full_name} registered for "${e.title}" (${regCount(e.id)}${e.capacity ? `/${e.capacity}` : ''}).`, e.id, 'event');
  save();
  return created({ event_id: e.id, student_id: me.id, registration_status: 'registered' }, 'Registration successful');
});
route('DELETE', '/events/:id/register', ({ me, params }) => {
  const reg = db.event_registrations.find((r) => r.event_id === params.id && r.student_id === me.id && r.registration_status === 'registered') || fail(404, 'You are not registered for this event');
  reg.registration_status = 'cancelled'; save();
  return res({ event_id: params.id, student_id: me.id, registration_status: 'cancelled' }, { message: 'Registration cancelled' });
});
route('GET', '/events/:id/registrations', ({ me, roles, params, query }) => {
  const e = find('events', params.id, 'Event'); ownerOrAdmin({ me, roles }, e.organizer_id);
  const rows = db.event_registrations.filter((r) => r.event_id === e.id && r.registration_status === 'registered' && matches(profileById(r.student_id)?.full_name, query.q))
    .map((r) => { const p = profileById(r.student_id); return { ...r, student: { ...person(r.student_id), email: p?.email, phone: p?.phone } }; });
  return list(rows.sort(byNewest()), { limit: 50, ...query });
});

/* ------------------------------- Services ------------------------------- */
crud({
  base: '/services', table: 'service_listings', ownerKey: 'provider_id', title: 'Service', createMsg: 'Service listing created successfully', visible: ['active'],
  schema: { title: { required: true, min: 3, max: 120 }, description: { required: true, min: 10, max: 3000 }, category: { required: true }, price: priceRule, status: { in: ['active', 'paused'] } },
  defaults: () => ({ status: 'active' }),
  view: (r, ctx, detail) => ({ ...r, provider: person(r.provider_id), ...(detail ? { provider_services: db.service_listings.filter((x) => x.provider_id === r.provider_id && x.status === 'active').length } : {}) }),
  filter: (r, q) => matches(`${r.title} ${r.description}`, q.q) && (!q.category || r.category === q.category) && (!q.max_price || (r.price ?? 0) <= +q.max_price),
  sort: (rows, q) => (q.sort === 'price_asc' ? rows.sort(cmpPrice) : q.sort === 'price_desc' ? rows.sort((a, b) => cmpPrice(b, a)) : rows.sort(byNewest())),
});

/* ------------------------------- Accommodation ------------------------------- */
crud({
  base: '/accommodations', table: 'accommodations', ownerKey: 'owner_id', title: 'Accommodation', createMsg: 'Accommodation listing created successfully', visible: ['available', 'full'],
  schema: { title: { required: true, min: 3, max: 140 }, address: { required: true, max: 200 }, description: { required: true, min: 10, max: 3000 }, rent: { required: true, ...priceRule }, room_type: { required: true, in: ['single', 'shared', 'self_contain', 'apartment', 'hostel_bed'], label: 'Room type' }, available_rooms: { required: true, type: 'number', min: 0, max: 500, label: 'Available rooms' }, latitude: { type: 'number', min: -90, max: 90 }, longitude: { type: 'number', min: -180, max: 180 }, amenities: { type: 'array' }, images: { type: 'array' }, status: { in: ['available', 'full', 'hidden'] } },
  defaults: () => ({ status: 'available', images: [], amenities: [] }),
  beforeSave: (d, ctx, ex) => { imagePaths('accommodation-images')(d.images); if (d.available_rooms !== undefined && !d.status) d.status = d.available_rooms === 0 ? 'full' : (ex?.status === 'hidden' ? 'hidden' : 'available'); if ((d.latitude === undefined) !== (d.longitude === undefined) && !ex) fail(422, 'Validation failed', [{ field: 'latitude', message: 'Provide both latitude and longitude' }]); },
  view: (r, ctx) => { const o = { ...r, owner: person(r.owner_id) }; if (ctx.query?.lat && r.latitude != null) o.distance_km = +distanceKm([+ctx.query.lat, +ctx.query.lng], [r.latitude, r.longitude]).toFixed(2); return o; },
  filter: (r, q) => matches(`${r.title} ${r.address} ${r.description}`, q.q) && (!q.room_type || r.room_type === q.room_type) && (!q.min_rent || r.rent >= +q.min_rent) && (!q.max_rent || r.rent <= +q.max_rent) && (q.available !== 'true' || r.available_rooms > 0)
    && (!q.lat || !q.radius_km || (r.latitude != null && distanceKm([+q.lat, +q.lng], [r.latitude, r.longitude]) <= +q.radius_km)),
  sort: (rows, q) => (q.sort === 'rent_asc' ? rows.sort((a, b) => a.rent - b.rent) : q.sort === 'rent_desc' ? rows.sort((a, b) => b.rent - a.rent) : q.sort === 'distance' && q.lat ? rows.sort((a, b) => distanceKm([+q.lat, +q.lng], [a.latitude, a.longitude]) - distanceKm([+q.lat, +q.lng], [b.latitude, b.longitude])) : rows.sort(byNewest())),
});

/* ------------------------------- Roommates ------------------------------- */
const roommateSchema = { title: { required: true, min: 5, max: 140 }, preferred_location: { required: true, max: 160, label: 'Preferred location' }, budget: { required: true, ...priceRule }, move_in_date: { required: true, type: 'date', label: 'Move-in date' }, gender_preference: { in: ['any', 'male', 'female'], label: 'Gender preference' }, preferences: { required: true, min: 10, max: 1500 }, status: { in: ['open', 'matched', 'closed'] } };
const rmView = (r) => ({ ...r, student: person(r.student_id) });
route('GET', '/roommates', ({ query }) => {
  const rows = db.roommate_listings.filter((r) => r.status === 'open' && matches(`${r.title} ${r.preferred_location} ${r.preferences}`, query.q) && (!query.max_budget || r.budget <= +query.max_budget) && (!query.gender_preference || r.gender_preference === query.gender_preference || r.gender_preference === 'any'));
  return list(rows.sort(byNewest()).map(rmView), query);
});
route('GET', '/roommates/mine', ({ me }) => res(db.roommate_listings.filter((r) => r.student_id === me.id).map(rmView)[0] || null));
route('GET', '/roommates/:id', ({ me, roles, params }) => { const r = find('roommate_listings', params.id, 'Roommate listing'); if (r.status === 'hidden' && r.student_id !== me.id && !roles.includes('admin')) fail(404, 'Roommate listing not found'); return res(rmView(r)); });
route('POST', '/roommates', ({ me, body }) => {
  if (db.roommate_listings.some((r) => r.student_id === me.id)) fail(409, 'You already have a roommate listing. Edit or delete it first.');
  const r = { id: uid(), student_id: me.id, gender_preference: 'any', status: 'open', ...validateBody(body, roommateSchema), created_at: now(), updated_at: now() };
  db.roommate_listings.push(r); save(); return created(rmView(r), 'Roommate listing created successfully');
});
route('PATCH', '/roommates/:id', ({ me, roles, params, body }) => { const r = find('roommate_listings', params.id, 'Roommate listing'); ownerOrAdmin({ me, roles }, r.student_id); Object.assign(r, validateBody(body, partial(roommateSchema)), { updated_at: now() }); save(); return res(rmView(r), { message: 'Roommate listing updated successfully' }); });
route('DELETE', '/roommates/:id', ({ me, roles, params }) => { const r = find('roommate_listings', params.id, 'Roommate listing'); ownerOrAdmin({ me, roles }, r.student_id); db.roommate_listings = db.roommate_listings.filter((x) => x.id !== r.id); save(); return res(null, { message: 'Roommate listing deleted successfully' }); });

/* ------------------------------- Study groups ------------------------------- */
const activeMembers = (gid) => db.study_group_members.filter((m) => m.group_id === gid && m.membership_status === 'active');
crud({
  base: '/study-groups', table: 'study_groups', ownerKey: 'creator_id', title: 'Study group', createMsg: 'Study group created successfully', visible: ['open', 'closed'],
  schema: { name: { required: true, min: 3, max: 100 }, subject: { required: true, max: 100 }, description: { required: true, min: 10, max: 1500 }, schedule: { max: 120 }, meeting_place: { max: 120, label: 'Meeting place' }, max_members: { type: 'number', min: 2, max: 200, label: 'Max members' }, status: { in: ['open', 'closed'] } },
  defaults: () => ({ status: 'open', max_members: 12 }),
  mine: false,
  afterCreate: (g, ctx) => db.study_group_members.push({ id: uid(), group_id: g.id, student_id: ctx.me.id, role: 'creator', membership_status: 'active', created_at: now() }),
  onDelete: (g) => { db.study_group_members = db.study_group_members.filter((m) => m.group_id !== g.id); },
  view: (g, ctx) => { const mem = db.study_group_members.find((m) => m.group_id === g.id && m.student_id === ctx.me.id); return { ...g, creator: person(g.creator_id), members_count: activeMembers(g.id).length, my_membership: mem ? { status: mem.membership_status, role: mem.role } : null }; },
  filter: (g, q) => matches(`${g.name} ${g.subject} ${g.description}`, q.q) && (!q.subject || matches(g.subject, q.subject)) && (!q.status || g.status === q.status),
});
route('GET', '/study-groups/mine', ({ me, query }) => {
  const ids = db.study_group_members.filter((m) => m.student_id === me.id).map((m) => m.group_id);
  return list(db.study_groups.filter((g) => ids.includes(g.id)).sort(byNewest()).map((g) => { const mem = db.study_group_members.find((m) => m.group_id === g.id && m.student_id === me.id); return { ...g, creator: person(g.creator_id), members_count: activeMembers(g.id).length, my_membership: { status: mem.membership_status, role: mem.role } }; }), query);
});
route('POST', '/study-groups/:id/join', ({ me, params }) => {
  const g = find('study_groups', params.id, 'Study group');
  if (db.study_group_members.some((m) => m.group_id === g.id && m.student_id === me.id)) fail(409, 'You are already a member of this group');
  if (g.status !== 'open') fail(409, 'This group is closed to new members');
  if (activeMembers(g.id).length >= (g.max_members || 12)) fail(409, 'This group is full');
  const m = { id: uid(), group_id: g.id, student_id: me.id, role: 'member', membership_status: 'active', created_at: now() };
  db.study_group_members.push(m);
  notify(g.creator_id, 'study_group', 'New member joined', `${me.full_name} joined "${g.name}".`, g.id, 'study_group'); save();
  return created({ group_id: g.id, student_id: me.id, membership_status: m.membership_status }, 'You joined the group');
});
route('DELETE', '/study-groups/:id/leave', ({ me, params }) => {
  const g = find('study_groups', params.id, 'Study group');
  const m = db.study_group_members.find((x) => x.group_id === g.id && x.student_id === me.id) || fail(404, 'You are not a member of this group');
  if (m.role === 'creator') fail(409, 'Group creators cannot leave. Delete the group instead.');
  db.study_group_members = db.study_group_members.filter((x) => x.id !== m.id); save();
  return res(null, { message: 'You left the group' });
});
route('GET', '/study-groups/:id/members', ({ params, query }) => { find('study_groups', params.id, 'Study group'); return list(activeMembers(params.id).sort((a, b) => (a.role === 'creator' ? -1 : 1) - (b.role === 'creator' ? -1 : 1)).map((m) => ({ ...m, student: person(m.student_id) })), { limit: 100, ...query }); });

/* ------------------------------- Community ------------------------------- */
const postView = (p, ctx) => ({ ...p, author: person(p.author_id), likes_count: db.post_likes.filter((l) => l.post_id === p.id).length, comments_count: db.comments.filter((c) => c.post_id === p.id && c.status !== 'hidden').length, liked_by_me: db.post_likes.some((l) => l.post_id === p.id && l.user_id === ctx.me.id) });
route('GET', '/posts', (ctx) => list(db.posts.filter((p) => p.status === 'published' && (!ctx.query.author_id || p.author_id === ctx.query.author_id) && matches(p.content, ctx.query.q)).sort(byNewest()).map((p) => postView(p, ctx)), { limit: 10, ...ctx.query }));
route('GET', '/posts/:id', (ctx) => { const p = find('posts', ctx.params.id, 'Post'); if (p.status !== 'published' && p.author_id !== ctx.me.id && !ctx.roles.includes('admin')) fail(404, 'Post not found'); return res(postView(p, ctx)); });
route('POST', '/posts', (ctx) => {
  const d = validateBody(ctx.body, { content: { required: true, min: 1, max: 2000 }, media: { type: 'array' } });
  (d.media || []).forEach((m) => { if (!m.startsWith('community-media/')) fail(422, 'Validation failed', [{ field: 'media', message: 'Invalid media path' }]); });
  if ((d.media || []).length > 4) fail(422, 'Validation failed', [{ field: 'media', message: 'You can attach at most 4 images' }]);
  const p = { id: uid(), author_id: ctx.me.id, university_id: ctx.me.university_id, media: [], status: 'published', ...d, created_at: now(), updated_at: now() };
  db.posts.push(p); save(); return created(postView(p, ctx), 'Post created successfully');
});
route('PATCH', '/posts/:id', (ctx) => { const p = find('posts', ctx.params.id, 'Post'); if (p.author_id !== ctx.me.id) fail(403, 'You can only edit your own posts'); Object.assign(p, validateBody(ctx.body, { content: { required: true, min: 1, max: 2000 } }), { updated_at: now(), edited: true }); save(); return res(postView(p, ctx), { message: 'Post updated successfully' }); });
route('DELETE', '/posts/:id', (ctx) => { const p = find('posts', ctx.params.id, 'Post'); ownerOrAdmin(ctx, p.author_id); db.posts = db.posts.filter((x) => x.id !== p.id); db.comments = db.comments.filter((c) => c.post_id !== p.id); db.post_likes = db.post_likes.filter((l) => l.post_id !== p.id); save(); return res(null, { message: 'Post deleted successfully' }); });
route('POST', '/posts/:id/like', ({ me, params }) => {
  const p = find('posts', params.id, 'Post');
  const ex = db.post_likes.find((l) => l.post_id === p.id && l.user_id === me.id);
  if (ex) db.post_likes = db.post_likes.filter((l) => l.id !== ex.id);
  else { db.post_likes.push({ id: uid(), post_id: p.id, user_id: me.id, created_at: now() }); if (p.author_id !== me.id) notify(p.author_id, 'community', `${me.full_name} liked your post`, p.content.slice(0, 90), p.id, 'post'); }
  save();
  return res({ post_id: p.id, liked: !ex, likes_count: db.post_likes.filter((l) => l.post_id === p.id).length }, { message: ex ? 'Like removed' : 'Post liked' });
});
const commentView = (c) => ({ ...c, author: person(c.author_id) });
route('GET', '/posts/:id/comments', ({ params, query }) => { find('posts', params.id, 'Post'); return list(db.comments.filter((c) => c.post_id === params.id && c.status !== 'hidden').sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).map(commentView), { limit: 50, ...query }); });
route('POST', '/posts/:id/comments', ({ me, params, body }) => {
  const p = find('posts', params.id, 'Post');
  const d = validateBody(body, { content: { required: true, min: 1, max: 1000 } });
  const c = { id: uid(), post_id: p.id, author_id: me.id, content: d.content, created_at: now(), updated_at: now() };
  db.comments.push(c);
  if (p.author_id !== me.id) notify(p.author_id, 'community', `${me.full_name} commented on your post`, d.content.slice(0, 90), p.id, 'post');
  save(); return created(commentView(c), 'Comment added');
});
route('PATCH', '/comments/:id', ({ me, params, body }) => { const c = find('comments', params.id, 'Comment'); if (c.author_id !== me.id) fail(403, 'You can only edit your own comments'); c.content = validateBody(body, { content: { required: true, min: 1, max: 1000 } }).content; c.updated_at = now(); c.edited = true; save(); return res(commentView(c), { message: 'Comment updated' }); });
route('DELETE', '/comments/:id', ({ me, roles, params }) => { const c = find('comments', params.id, 'Comment'); ownerOrAdmin({ me, roles }, c.author_id); db.comments = db.comments.filter((x) => x.id !== c.id); save(); return res(null, { message: 'Comment deleted' }); });

/* ------------------------------- Food vendors ------------------------------- */
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
export function isOpenNow(hours, at = new Date()) {
  const h = hours?.[DAYS[at.getDay()]]; if (!h || h === 'closed') return false;
  const [o, c] = h.split('-'); const mins = at.getHours() * 60 + at.getMinutes();
  const m = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
  return m(c) > m(o) ? mins >= m(o) && mins < m(c) : mins >= m(o) || mins < m(c);
}
const fvSchema = { business_name: { required: true, min: 2, max: 100, label: 'Business name' }, description: { required: true, min: 10, max: 1500 }, category: { required: true }, location: { required: true, max: 160 }, latitude: { type: 'number', min: -90, max: 90 }, longitude: { type: 'number', min: -180, max: 180 }, opening_hours: {}, phone: { max: 24 }, price_range: { in: ['₦', '₦–₦₦', '₦₦', '₦₦–₦₦₦', '₦₦₦'], label: 'Price range' }, image_path: {}, status: { in: ['active', 'closed'] } };
const fvFilter = (v, q) => matches(`${v.business_name} ${v.description} ${v.category} ${v.location}`, q.q) && (!q.category || v.category === q.category) && (q.open_now !== 'true' || isOpenNow(v.opening_hours)) && (!q.lat || !q.radius_km || (v.latitude != null && distanceKm([+q.lat, +q.lng], [v.latitude, v.longitude]) <= +q.radius_km));
const fvView = (v, ctx) => ({ ...v, owner: person(v.owner_id), is_open_now: isOpenNow(v.opening_hours), ...(ctx.query?.lat && v.latitude != null ? { distance_km: +distanceKm([+ctx.query.lat, +ctx.query.lng], [v.latitude, v.longitude]).toFixed(2) } : {}) });
crud({
  base: '/food-vendors', table: 'food_vendors', ownerKey: 'owner_id', title: 'Food vendor', mine: false, visible: ['active', 'closed'], canCreate: policy.canCreateFoodVendor, createMsg: 'Food vendor profile created successfully',
  schema: fvSchema, defaults: () => ({ status: 'active', opening_hours: {} }), view: fvView, filter: fvFilter,
  beforeSave: (d) => { if (d.image_path && !d.image_path.startsWith('vendor-images/')) fail(422, 'Validation failed', [{ field: 'image_path', message: 'Invalid image path' }]); },
  sort: (rows, q) => (q.lat ? rows.sort((a, b) => distanceKm([+q.lat, +q.lng], [a.latitude, a.longitude]) - distanceKm([+q.lat, +q.lng], [b.latitude, b.longitude])) : rows.sort((a, b) => a.business_name.localeCompare(b.business_name))),
});
route('GET', '/food-vendors/search', (ctx) => { if (!ctx.query.q) fail(400, 'Search query "q" is required'); return list(db.food_vendors.filter((v) => v.status !== 'hidden' && fvFilter(v, ctx.query)).map((v) => fvView(v, ctx)), ctx.query); });

/* ------------------------------- Opportunities ------------------------------- */
crud({
  base: '/opportunities', table: 'opportunities', ownerKey: 'publisher_id', title: 'Opportunity', visible: ['active'], canCreate: policy.canCreateOpportunity, createMsg: 'Opportunity created successfully',
  schema: { title: { required: true, min: 3, max: 140 }, description: { required: true, min: 10, max: 4000 }, opportunity_type: { required: true, in: ['scholarship', 'internship', 'job', 'fellowship', 'grant', 'competition', 'volunteering', 'other'], label: 'Type' }, organization: { max: 120 }, location: { max: 120 }, deadline: { type: 'date' }, application_url: { required: true, label: 'Application URL' }, status: { in: ['active', 'closed'] } },
  defaults: () => ({ status: 'active' }),
  beforeSave: (d) => { if (d.application_url && !/^https?:\/\//.test(d.application_url)) fail(422, 'Validation failed', [{ field: 'application_url', message: 'Enter a valid URL starting with http(s)://' }]); },
  view: (o) => ({ ...o, publisher: person(o.publisher_id) }),
  filter: (o, q) => matches(`${o.title} ${o.description} ${o.organization}`, q.q) && (!q.opportunity_type || o.opportunity_type === q.opportunity_type) && (q.open === 'false' ? o.deadline && new Date(o.deadline) < new Date() : q.open === 'true' ? !o.deadline || new Date(o.deadline) >= new Date() : true),
  sort: (rows, q) => (q.sort === 'newest' ? rows.sort(byNewest()) : rows.sort((a, b) => new Date(a.deadline || 9e15) - new Date(b.deadline || 9e15))),
});

/* ------------------------------- Organizations ------------------------------- */
const orgMembers = (id) => db.organization_members.filter((m) => m.organization_id === id && m.membership_status === 'active');
const orgView = (o, ctx) => { const mem = db.organization_members.find((m) => m.organization_id === o.id && m.student_id === ctx.me.id); return { ...o, creator: person(o.created_by), members_count: orgMembers(o.id).length, my_membership: mem ? { role: mem.role, status: mem.membership_status } : null }; };
const orgSchema = { name: { required: true, min: 3, max: 100 }, description: { required: true, min: 10, max: 2000 }, category: { max: 60 }, logo_path: {} };
crud({
  base: '/organizations', table: 'organizations', ownerKey: 'created_by', title: 'Organization', mine: false, visible: ['active'], canCreate: policy.canCreateOrganization, createMsg: 'Organization created successfully',
  schema: orgSchema, defaults: () => ({ status: 'active' }), view: orgView, canEdit: (ctx, o) => isOrgManager(o.id, ctx.me, ctx.roles),
  beforeSave: (d) => { if (d.logo_path && !d.logo_path.startsWith('organization-logos/')) fail(422, 'Validation failed', [{ field: 'logo_path', message: 'Invalid logo path' }]); },
  filter: (o, q) => matches(`${o.name} ${o.description}`, q.q) && (!q.category || o.category === q.category),
  afterCreate: (o, ctx) => { db.organization_members.push({ id: uid(), organization_id: o.id, student_id: ctx.me.id, role: 'admin', membership_status: 'active', created_at: now() }); if (!rolesOf(ctx.me.id).includes('org_admin')) db.user_roles.push({ id: uid(), user_id: ctx.me.id, role: 'org_admin' }); },
  onDelete: (o) => { db.organization_members = db.organization_members.filter((m) => m.organization_id !== o.id); },
});
function isOrgManager(orgId, me, roles) { return roles.includes('admin') || db.organization_members.some((m) => m.organization_id === orgId && m.student_id === me.id && m.role === 'admin' && m.membership_status === 'active'); }
route('GET', '/organizations/mine', ({ me, query }) => {
  const mems = db.organization_members.filter((m) => m.student_id === me.id);
  return list(mems.map((m) => ({ o: db.organizations.find((x) => x.id === m.organization_id), m })).filter((x) => x.o).sort((a, b) => (a.m.role === 'admin' ? -1 : 1) - (b.m.role === 'admin' ? -1 : 1)).map(({ o }) => orgView(o, { me })), query);
});
route('POST', '/organizations/:id/join', ({ me, params }) => {
  const o = find('organizations', params.id, 'Organization');
  if (db.organization_members.some((m) => m.organization_id === o.id && m.student_id === me.id)) fail(409, 'You already belong to this organization');
  const m = { id: uid(), organization_id: o.id, student_id: me.id, role: 'member', membership_status: 'active', created_at: now() };
  db.organization_members.push(m); notify(o.created_by, 'organization', 'New member', `${me.full_name} joined ${o.name}.`, o.id, 'organization'); save();
  return created({ organization_id: o.id, student_id: me.id, role: 'member', membership_status: m.membership_status }, `You joined ${o.name}`);
});
route('DELETE', '/organizations/:id/leave', ({ me, params }) => {
  const o = find('organizations', params.id, 'Organization');
  const m = db.organization_members.find((x) => x.organization_id === o.id && x.student_id === me.id) || fail(404, 'You are not a member of this organization');
  if (o.created_by === me.id) fail(409, 'The creator cannot leave. Delete the organization instead.');
  db.organization_members = db.organization_members.filter((x) => x.id !== m.id); save();
  return res(null, { message: 'You left the organization' });
});
route('GET', '/organizations/:id/members', ({ params, query }) => { find('organizations', params.id, 'Organization'); return list(orgMembers(params.id).sort((a, b) => (a.role === 'admin' ? -1 : 1) - (b.role === 'admin' ? -1 : 1)).map((m) => ({ ...m, student: person(m.student_id) })), { limit: 100, ...query }); });

/* ------------------------------- Vendors (business portal) ------------------------------- */
const vSchema = { business_name: { required: true, min: 2, max: 100, label: 'Business name' }, description: { required: true, min: 10, max: 1500 }, category: { required: true }, location: { required: true, max: 160 }, phone: { max: 24 }, email: { max: 120 }, website: { max: 200 }, logo_path: {} };
const vView = (v) => ({ ...v, owner: person(v.owner_id) });
route('GET', '/vendors', ({ query }) => list(db.vendor_profiles.filter((v) => matches(`${v.business_name} ${v.description} ${v.location}`, query.q) && (!query.category || v.category === query.category) && (!query.verified || (query.verified === 'true') === (v.verification_status === 'verified'))).sort((a, b) => (b.verification_status === 'verified') - (a.verification_status === 'verified') || byNewest()(a, b)).map(vView), query));
route('GET', '/vendors/me', ({ me }) => { const v = db.vendor_profiles.find((x) => x.owner_id === me.id); if (!v) fail(404, 'You have not created a business profile yet'); return res(vView(v)); });
route('POST', '/vendors', ({ me, body }) => {
  if (db.vendor_profiles.some((v) => v.owner_id === me.id)) fail(409, 'You already have a business profile');
  const v = { id: uid(), owner_id: me.id, university_id: me.university_id, verification_status: 'unverified', ...validateBody(body, vSchema), created_at: now(), updated_at: now() };
  db.vendor_profiles.push(v);
  if (!rolesOf(me.id).includes('vendor')) db.user_roles.push({ id: uid(), user_id: me.id, role: 'vendor' });
  save(); return created(vView(v), 'Business profile created successfully');
});
route('PATCH', '/vendors/me', ({ me, body }) => { const v = db.vendor_profiles.find((x) => x.owner_id === me.id) || fail(404, 'You have not created a business profile yet'); Object.assign(v, validateBody(body, partial(vSchema)), { updated_at: now() }); save(); return res(vView(v), { message: 'Business profile updated successfully' }); });
route('GET', '/vendors/:id', ({ params }) => res(vView(find('vendor_profiles', params.id, 'Business'))));
route('POST', '/vendors/:id/verification', ({ me, authId, params, body }) => {
  const v = find('vendor_profiles', params.id, 'Business'); if (v.owner_id !== me.id) fail(403, 'You can only verify your own business');
  const d = validateBody(body, { document_path: { required: true, label: 'Document' } });
  if (!d.document_path.startsWith('verification-documents/') || !d.document_path.includes(`/${authId}/`)) fail(422, 'Validation failed', [{ field: 'document_path', message: 'Document path is invalid for this account' }]);
  if (v.verification_status === 'verified') fail(409, 'This business is already verified');
  v.verification_status = 'pending'; v.verification_document = d.document_path; v.updated_at = now(); save();
  return res(vView(v), { message: 'Verification submitted for review' });
});

/* ------------------------------- Messaging ------------------------------- */
import { bus } from './bus';
const members = (cid) => db.conversation_members.filter((m) => m.conversation_id === cid).map((m) => m.user_id);
const lastMsg = (cid) => db.messages.filter((m) => m.conversation_id === cid).sort(byNewest())[0] || null;
const msgView = (m) => ({ ...m, content: m.deleted ? '' : m.content });
const convView = (c, me) => { const other = members(c.id).find((u) => u !== me.id); const lm = lastMsg(c.id); return { ...c, participant: person(other), last_message: lm ? msgView(lm) : null, updated_at: lm?.created_at || c.created_at }; };
const assertMember = (cid, me) => { find('conversations', cid, 'Conversation'); if (!members(cid).includes(me.id)) fail(403, 'You are not a member of this conversation'); };
route('GET', '/conversations', ({ me, query }) => list(db.conversations.filter((c) => members(c.id).includes(me.id)).map((c) => convView(c, me)).sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at)), { limit: 50, ...query }));
route('POST', '/conversations', ({ me, body }) => {
  const d = validateBody(body, { participant_id: { required: true, label: 'Participant' } });
  if (d.participant_id === me.id) fail(422, 'Validation failed', [{ field: 'participant_id', message: 'You cannot message yourself' }]);
  const other = profileById(d.participant_id) || fail(404, 'User not found');
  if (other.status !== 'active') fail(409, 'This user cannot receive messages');
  const ex = db.conversations.find((c) => { const m = members(c.id); return m.length === 2 && m.includes(me.id) && m.includes(other.id); });
  if (ex) return res(convView(ex, me), { message: 'Conversation found' });
  const c = { id: uid(), conversation_type: 'direct', created_at: now(), updated_at: now() };
  db.conversations.push(c); db.conversation_members.push({ id: uid(), conversation_id: c.id, user_id: me.id }, { id: uid(), conversation_id: c.id, user_id: other.id }); save();
  return created(convView(c, me), 'Conversation created');
});
route('GET', '/conversations/:id', ({ me, params }) => { assertMember(params.id, me); return res(convView(db.conversations.find((c) => c.id === params.id), me)); });
route('GET', '/conversations/:id/messages', ({ me, params, query }) => {
  assertMember(params.id, me);
  const all = db.messages.filter((m) => m.conversation_id === params.id && m.status !== 'hidden').sort(byNewest());
  const limit = Math.min(100, +query.limit || 40); const page = Math.max(1, +query.page || 1);
  const items = all.slice((page - 1) * limit, page * limit).reverse().map(msgView);
  return res(items, { meta: { page, limit, total: all.length, totalPages: Math.max(1, Math.ceil(all.length / limit)) } });
});
const CANNED = ['Sounds good!', 'Thanks for reaching out 😊', 'Let me check and get back to you shortly.', 'Sure, that works for me.', 'Can we do tomorrow afternoon?', 'Yes, still available!'];
route('POST', '/conversations/:id/messages', ({ me, params, body }) => {
  assertMember(params.id, me);
  const d = validateBody(body, { content: { required: true, min: 1, max: 2000, label: 'Message' } });
  const m = { id: uid(), conversation_id: params.id, sender_id: me.id, content: d.content, created_at: now(), edited_at: null, deleted: false };
  db.messages.push(m);
  const other = members(params.id).find((u) => u !== me.id);
  notify(other, 'message', `New message from ${me.full_name}`, d.content.slice(0, 100), params.id, 'conversation');
  bus.emit('messages', { type: 'INSERT', row: m });
  // Demo only: seeded (non-login) students reply so Realtime delivery is visible.
  if (profileById(other)?.auth_user_id?.startsWith('u-x')) {
    setTimeout(() => {
      const r = { id: uid(), conversation_id: params.id, sender_id: other, content: CANNED[Math.floor(Math.random() * CANNED.length)], created_at: now(), edited_at: null, deleted: false };
      db.messages.push(r); notify(me.id, 'message', `New message from ${profileById(other).full_name}`, r.content, params.id, 'conversation'); bus.emit('messages', { type: 'INSERT', row: r }); save();
    }, 2200);
  }
  save();
  return created(m, 'Message sent successfully');
});
route('PATCH', '/messages/:id', ({ me, params, body }) => { const m = find('messages', params.id, 'Message'); if (m.sender_id !== me.id) fail(403, 'You can only edit your own messages'); if (m.deleted) fail(409, 'This message was deleted'); m.content = validateBody(body, { content: { required: true, min: 1, max: 2000, label: 'Message' } }).content; m.edited_at = now(); save(); bus.emit('messages', { type: 'UPDATE', row: m }); return res(m, { message: 'Message updated' }); });
route('DELETE', '/messages/:id', ({ me, params }) => { const m = find('messages', params.id, 'Message'); if (m.sender_id !== me.id) fail(403, 'You can only delete your own messages'); m.deleted = true; m.content = ''; save(); bus.emit('messages', { type: 'UPDATE', row: m }); return res(null, { message: 'Message deleted' }); });
