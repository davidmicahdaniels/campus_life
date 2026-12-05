import { db, uid, now, save } from './db';
import { route } from './router';
import { fail, res, created, list, validateBody, byNewest, matches, rolesOf, person, profileById, verificationStatusOf, notify, find } from './helpers';
import { NOTIFICATION_TYPES } from '../../../constants/enums';

/** content_type → table/owner/status mapping used by reports & moderation */
export const CONTENT = {
  listing: { table: 'marketplace_listings', owner: 'seller_id', title: 'title', hide: 'hidden', show: 'active' },
  service: { table: 'service_listings', owner: 'provider_id', title: 'title', hide: 'hidden', show: 'active' },
  event: { table: 'events', owner: 'organizer_id', title: 'title', hide: 'hidden', show: 'published' },
  accommodation: { table: 'accommodations', owner: 'owner_id', title: 'title', hide: 'hidden', show: 'available' },
  roommate: { table: 'roommate_listings', owner: 'student_id', title: 'title', hide: 'hidden', show: 'open' },
  study_group: { table: 'study_groups', owner: 'creator_id', title: 'name', hide: 'hidden', show: 'open' },
  post: { table: 'posts', owner: 'author_id', title: 'content', hide: 'hidden', show: 'published' },
  comment: { table: 'comments', owner: 'author_id', title: 'content', hide: 'hidden', show: 'published' },
  organization: { table: 'organizations', owner: 'created_by', title: 'name', hide: 'hidden', show: 'active' },
  opportunity: { table: 'opportunities', owner: 'publisher_id', title: 'title', hide: 'hidden', show: 'active' },
  food_vendor: { table: 'food_vendors', owner: 'owner_id', title: 'business_name', hide: 'hidden', show: 'active' },
  message: { table: 'messages', owner: 'sender_id', title: 'content', hide: 'hidden', show: 'visible' },
  user: { table: 'profiles', owner: 'id', title: 'full_name', hide: 'suspended', show: 'active' },
};
const preview = (type, id) => {
  const c = CONTENT[type]; const row = c && db[c.table].find((r) => r.id === id);
  if (!row) return { exists: false };
  return { exists: true, title: String(row[c.title] || '').slice(0, 140), owner_id: row[c.owner], status: row.status ?? null };
};

const authEmail = (authId) => { try { return JSON.parse(localStorage.getItem('cl_mock_auth_users') || '[]').find((u) => u.id === authId)?.email; } catch { return null; } };
const fullProfile = (p) => ({ ...p, roles: rolesOf(p.id), verification_status: verificationStatusOf(p.id) });

/* ------------------------------- Students ------------------------------- */
route('POST', '/students/profile', ({ authId, body }) => {
  if (db.profiles.some((p) => p.auth_user_id === authId)) fail(409, 'A profile already exists for this account');
  const d = validateBody(body, {
    full_name: { required: true, min: 2, max: 80, label: 'Full name' }, phone: { max: 24 }, university_id: { required: true, label: 'University' },
    department: { required: true, max: 80 }, faculty: { max: 80 }, level: { required: true }, bio: { max: 500 },
  });
  const profile = { id: uid(), auth_user_id: authId, email: authEmail(authId) || 'unknown@campus.edu', avatar_path: null, status: 'active', is_verified: false, created_at: now(), updated_at: now(), ...d };
  db.profiles.push(profile);
  db.user_roles.push({ id: uid(), user_id: profile.id, role: 'student' });
  notify(profile.id, 'system', 'Welcome to Campus Life 👋', 'Verify your student status to unlock posting and registration features.');
  save();
  return created(fullProfile(profile), 'Profile created successfully');
}, { noProfile: true });

route('GET', '/students/me', ({ me }) => { if (!me) fail(404, 'Profile not found'); return res(fullProfile(me), { message: 'Profile retrieved successfully' }); }, { noProfile: true });
route('PATCH', '/students/me', ({ me, body }) => {
  const d = validateBody(body, { full_name: { min: 2, max: 80, label: 'Full name' }, phone: { max: 24 }, department: { max: 80 }, faculty: { max: 80 }, level: {}, bio: { max: 500 }, avatar_path: {} });
  if (d.avatar_path && !d.avatar_path.startsWith('student-avatars/')) fail(422, 'Validation failed', [{ field: 'avatar_path', message: 'Invalid avatar path' }]);
  Object.assign(me, d, { updated_at: now() }); save();
  return res(fullProfile(me), { message: 'Profile updated successfully' });
});
route('DELETE', '/students/me', ({ me }) => {
  me.deletion_requested_at = now();
  db.user_roles.filter((r) => r.role === 'admin').forEach((r) => notify(r.user_id, 'system', 'Account deletion requested', `${me.full_name} requested account deletion.`, me.id, 'user'));
  save();
  return res({ requested: true }, { message: 'Account deletion requested. Your data will be removed within 30 days.' });
});
route('GET', '/students/:id', ({ params }) => {
  const p = profileById(params.id) || fail(404, 'Student not found');
  if (p.status === 'banned') fail(404, 'Student not found');
  const roles = rolesOf(p.id);
  return res({
    ...person(p.id), faculty: p.faculty, bio: p.bio, university_id: p.university_id, created_at: p.created_at, status: p.status,
    roles: roles.filter((r) => r !== 'admin'), stats: {
      listings: db.marketplace_listings.filter((l) => l.seller_id === p.id && l.status === 'active').length,
      posts: db.posts.filter((x) => x.author_id === p.id && x.status === 'published').length,
      groups: db.study_group_members.filter((m) => m.student_id === p.id && m.membership_status === 'active').length,
    },
  });
});

/* ------------------------------- Verification ------------------------------- */
route('POST', '/verification', ({ me, authId, body }) => {
  const d = validateBody(body, { document_path: { required: true, label: 'Document' } });
  if (!d.document_path.startsWith('verification-documents/') || !d.document_path.includes(`/${authId}/`)) fail(422, 'Validation failed', [{ field: 'document_path', message: 'Document path is invalid for this account' }]);
  const status = verificationStatusOf(me.id);
  if (status === 'approved') fail(409, 'You are already verified');
  if (status === 'pending') fail(409, 'You already have a pending verification request');
  const r = { id: uid(), student_id: me.id, document_path: d.document_path, status: 'pending', reviewed_by: null, reviewed_at: null, review_note: null, created_at: now() };
  db.verification_requests.push(r);
  db.user_roles.filter((x) => x.role === 'admin').forEach((x) => notify(x.user_id, 'system', 'New verification request', `${me.full_name} submitted a document for review.`, r.id, 'verification'));
  save();
  return created(r, 'Verification request submitted');
});
route('GET', '/verification/me', ({ me }) => {
  const history = db.verification_requests.filter((v) => v.student_id === me.id).sort(byNewest());
  return res({ status: verificationStatusOf(me.id), request: history[0] || null, history });
});

const vrView = (v, detail) => ({ ...v, student: { ...person(v.student_id), email: profileById(v.student_id)?.email, department: profileById(v.student_id)?.department, ...(detail ? { phone: profileById(v.student_id)?.phone, faculty: profileById(v.student_id)?.faculty } : {}) }, reviewer: v.reviewed_by ? person(v.reviewed_by) : null });
route('GET', '/admin/verifications', ({ query }) => {
  let rows = db.verification_requests.filter((v) => (!query.status || query.status === v.status) && (!query.q || matches(profileById(v.student_id)?.full_name, query.q) || matches(profileById(v.student_id)?.email, query.q)));
  rows = rows.sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0) || byNewest()(a, b));
  return list(rows.map((v) => vrView(v)), query);
}, { auth: 'admin' });
route('GET', '/admin/verifications/:id', ({ params }) => res(vrView(find('verification_requests', params.id, 'Verification request'), true)), { auth: 'admin' });
route('PATCH', '/admin/verifications/:id', ({ me, params, body }) => {
  const v = find('verification_requests', params.id, 'Verification request');
  const d = validateBody(body, { status: { required: true, in: ['approved', 'rejected'] }, review_note: { max: 500, label: 'Review note' } });
  if (d.status === 'rejected' && !d.review_note) fail(422, 'Validation failed', [{ field: 'review_note', message: 'A note is required when rejecting a request' }]);
  if (v.status !== 'pending') fail(409, 'This request has already been reviewed');
  Object.assign(v, { status: d.status, review_note: d.review_note || null, reviewed_by: me.id, reviewed_at: now() });
  const p = profileById(v.student_id); if (p) p.is_verified = d.status === 'approved';
  notify(v.student_id, 'verification', d.status === 'approved' ? 'Your student verification was approved' : 'Your verification needs attention', d.status === 'approved' ? 'You now have full access to Campus Life.' : (d.review_note || 'Please resubmit a clearer document.'), v.id, 'verification');
  save();
  return res(vrView(v, true), { message: `Verification ${d.status}` });
}, { auth: 'admin' });

/* ------------------------------- Dashboard ------------------------------- */
route('GET', '/dashboard', ({ me }) => {
  const today = Date.now();
  const unread = db.notifications.filter((n) => n.user_id === me.id && !n.is_read).length;
  return res({
    student: fullProfile(me),
    verification_status: verificationStatusOf(me.id),
    announcements: db.announcements.filter((a) => a.status === 'published').sort((a, b) => ({ urgent: 3, high: 2, normal: 1, low: 0 }[b.priority] - { urgent: 3, high: 2, normal: 1, low: 0 }[a.priority]) || byNewest('published_at')(a, b)).slice(0, 3),
    upcoming_events: db.events.filter((e) => e.status === 'published' && new Date(e.end_date) > today).sort((a, b) => new Date(a.start_date) - new Date(b.start_date)).slice(0, 4)
      .map((e) => ({ ...e, registered_count: db.event_registrations.filter((r) => r.event_id === e.id && r.registration_status === 'registered').length, is_registered: db.event_registrations.some((r) => r.event_id === e.id && r.student_id === me.id && r.registration_status === 'registered') })),
    marketplace_listings: db.marketplace_listings.filter((l) => l.status === 'active').sort(byNewest()).slice(0, 4).map((l) => ({ ...l, seller: person(l.seller_id) })),
    community_posts: db.posts.filter((p) => p.status === 'published').sort(byNewest()).slice(0, 3).map((p) => ({ ...p, author: person(p.author_id), likes_count: db.post_likes.filter((x) => x.post_id === p.id).length, comments_count: db.comments.filter((x) => x.post_id === p.id && x.status !== 'hidden').length })),
    opportunities: db.opportunities.filter((o) => o.status === 'active' && (!o.deadline || new Date(o.deadline) > today)).sort((a, b) => new Date(a.deadline || 9e15) - new Date(b.deadline || 9e15)).slice(0, 4),
    notifications: { unread_count: unread },
    summary: {
      registered_events: db.event_registrations.filter((r) => r.student_id === me.id && r.registration_status === 'registered').length,
      my_listings: db.marketplace_listings.filter((l) => l.seller_id === me.id && l.status === 'active').length,
      study_groups: db.study_group_members.filter((m) => m.student_id === me.id && m.membership_status === 'active').length,
      organizations: db.organization_members.filter((m) => m.student_id === me.id && m.membership_status === 'active').length,
    },
  }, { message: 'Dashboard retrieved successfully' });
});

/* ------------------------------- Notifications ------------------------------- */
route('GET', '/notifications', ({ me, query }) => {
  let rows = db.notifications.filter((n) => n.user_id === me.id && (!query.type || n.type === query.type) && (query.unread !== 'true' || !n.is_read));
  return list(rows.sort(byNewest()), query);
});
route('GET', '/notifications/unread-count', ({ me }) => res({ unread_count: db.notifications.filter((n) => n.user_id === me.id && !n.is_read).length }));
route('PATCH', '/notifications/read-all', ({ me }) => { db.notifications.forEach((n) => { if (n.user_id === me.id) n.is_read = true; }); save(); return res({ unread_count: 0 }, { message: 'All notifications marked as read' }); });
route('PATCH', '/notifications/:id/read', ({ me, params }) => {
  const n = find('notifications', params.id, 'Notification'); if (n.user_id !== me.id) fail(403, 'Forbidden');
  n.is_read = true; save(); return res(n, { message: 'Notification marked as read' });
});
route('GET', '/notifications/preferences', ({ me }) => res(NOTIFICATION_TYPES.map((t) => ({ notification_type: t.value, enabled: db.notification_preferences.find((p) => p.user_id === me.id && p.notification_type === t.value)?.enabled ?? true }))));
route('PATCH', '/notifications/preferences', ({ me, body }) => {
  if (!Array.isArray(body?.preferences)) fail(422, 'Validation failed', [{ field: 'preferences', message: 'Preferences must be a list' }]);
  body.preferences.forEach(({ notification_type, enabled }) => {
    if (!NOTIFICATION_TYPES.some((t) => t.value === notification_type)) return;
    const ex = db.notification_preferences.find((p) => p.user_id === me.id && p.notification_type === notification_type);
    if (ex) ex.enabled = !!enabled; else db.notification_preferences.push({ id: uid(), user_id: me.id, notification_type, enabled: !!enabled });
  });
  save();
  return res(NOTIFICATION_TYPES.map((t) => ({ notification_type: t.value, enabled: db.notification_preferences.find((p) => p.user_id === me.id && p.notification_type === t.value)?.enabled ?? true })), { message: 'Preferences updated' });
});

/* ------------------------------- Announcements ------------------------------- */
const annView = (a) => ({ ...a, author: person(a.author_id) });
route('GET', '/announcements', ({ me, roles, query }) => {
  const admin = roles.includes('admin');
  let rows = db.announcements.filter((a) => (admin && query.status ? (query.status === 'all' || a.status === query.status) : a.status === 'published') && (!query.priority || a.priority === query.priority) && (matches(a.title + a.content, query.q)));
  const w = { urgent: 3, high: 2, normal: 1, low: 0 };
  rows = rows.sort((a, b) => (query.sort === 'priority' ? w[b.priority] - w[a.priority] : 0) || byNewest('published_at')(a, b));
  void me;
  return list(rows.map(annView), query);
});
route('GET', '/announcements/:id', ({ roles, params }) => { const a = find('announcements', params.id, 'Announcement'); if (a.status !== 'published' && !roles.includes('admin')) fail(404, 'Announcement not found'); return res(annView(a)); });
const annSchema = { title: { required: true, min: 3, max: 140 }, content: { required: true, min: 10, max: 5000 }, priority: { in: ['low', 'normal', 'high', 'urgent'] }, status: { in: ['published', 'draft', 'archived'] } };
route('POST', '/admin/announcements', ({ me, body }) => {
  const d = validateBody(body, annSchema);
  const a = { id: uid(), author_id: me.id, university_id: me.university_id, priority: 'normal', status: 'published', ...d, published_at: now(), created_at: now(), updated_at: now() };
  db.announcements.push(a);
  if (a.status === 'published') db.profiles.filter((p) => p.status === 'active').forEach((p) => notify(p.id, 'announcement', a.title, a.content.slice(0, 120), a.id, 'announcement'));
  save();
  return created(annView(a), 'Announcement published');
}, { auth: 'admin' });
route('PATCH', '/admin/announcements/:id', ({ params, body }) => { const a = find('announcements', params.id, 'Announcement'); Object.assign(a, validateBody(body, Object.fromEntries(Object.entries(annSchema).map(([k, v]) => [k, { ...v, required: false }]))), { updated_at: now() }); save(); return res(annView(a), { message: 'Announcement updated' }); }, { auth: 'admin' });
route('DELETE', '/admin/announcements/:id', ({ params }) => { find('announcements', params.id, 'Announcement'); db.announcements = db.announcements.filter((a) => a.id !== params.id); save(); return res(null, { message: 'Announcement deleted' }); }, { auth: 'admin' });

/* ------------------------------- Directory ------------------------------- */
const locSchema = { name: { required: true, min: 2, max: 120 }, category: { required: true }, description: { max: 1000 }, address: { max: 200 }, latitude: { required: true, type: 'number', min: -90, max: 90 }, longitude: { required: true, type: 'number', min: -180, max: 180 } };
const locFilter = (q) => db.campus_locations.filter((l) => (!q.category || l.category === q.category) && matches(`${l.name} ${l.description} ${l.address}`, q.q));
route('GET', '/directory', ({ query }) => list(locFilter(query).sort((a, b) => a.name.localeCompare(b.name)), { limit: 100, ...query }));
route('GET', '/directory/search', ({ query }) => { if (!query.q) fail(400, 'Search query "q" is required'); return list(locFilter(query), query); });
route('GET', '/directory/:id', ({ params }) => res(find('campus_locations', params.id, 'Location')));
route('POST', '/admin/directory', ({ me, body }) => { const l = { id: uid(), university_id: me.university_id, ...validateBody(body, locSchema), created_at: now(), updated_at: now() }; db.campus_locations.push(l); save(); return created(l, 'Location created'); }, { auth: 'admin' });
route('PATCH', '/admin/directory/:id', ({ params, body }) => { const l = find('campus_locations', params.id, 'Location'); Object.assign(l, validateBody(body, Object.fromEntries(Object.entries(locSchema).map(([k, v]) => [k, { ...v, required: false }]))), { updated_at: now() }); save(); return res(l, { message: 'Location updated' }); }, { auth: 'admin' });
route('DELETE', '/admin/directory/:id', ({ params }) => { find('campus_locations', params.id, 'Location'); db.campus_locations = db.campus_locations.filter((l) => l.id !== params.id); save(); return res(null, { message: 'Location deleted' }); }, { auth: 'admin' });

/* ------------------------------- Admin: overview, users ------------------------------- */
const series = (rows, days = 14) => Array.from({ length: days }, (_, i) => {
  const day = new Date(); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - (days - 1 - i));
  const next = new Date(day); next.setDate(next.getDate() + 1);
  return { date: day.toISOString().slice(0, 10), count: rows.filter((r) => { const t = new Date(r.created_at); return t >= day && t < next; }).length };
});
route('GET', '/admin/dashboard', () => {
  const pendingV = db.verification_requests.filter((v) => v.status === 'pending');
  const openR = db.reports.filter((r) => r.status === 'open' || r.status === 'reviewing');
  return res({
    totals: {
      users: db.profiles.length, verified_users: db.profiles.filter((p) => p.is_verified).length, suspended_users: db.profiles.filter((p) => p.status !== 'active').length,
      pending_verifications: pendingV.length, open_reports: openR.length,
      listings: db.marketplace_listings.filter((l) => l.status === 'active').length, events: db.events.filter((e) => e.status === 'published').length,
      posts: db.posts.filter((p) => p.status === 'published').length, services: db.service_listings.length, accommodations: db.accommodations.length,
      groups: db.study_groups.length, organizations: db.organizations.length, vendors: db.vendor_profiles.length, opportunities: db.opportunities.length,
    },
    activity: { users: series(db.profiles), posts: series(db.posts), listings: series(db.marketplace_listings), registrations: series(db.event_registrations) },
    content_breakdown: [['Marketplace', db.marketplace_listings.length], ['Services', db.service_listings.length], ['Events', db.events.length], ['Accommodation', db.accommodations.length], ['Posts', db.posts.length], ['Opportunities', db.opportunities.length]].map(([label, count]) => ({ label, count })),
    recent_reports: openR.sort(byNewest()).slice(0, 5).map((r) => ({ ...r, reporter: person(r.reporter_id) })),
    recent_verifications: pendingV.sort(byNewest()).slice(0, 5).map((v) => vrView(v)),
  });
}, { auth: 'admin' });

const userView = (p) => ({ ...fullProfile(p), email: p.email });
route('GET', '/admin/users', ({ query }) => {
  const rows = db.profiles.filter((p) => (!query.status || p.status === query.status) && (!query.role || rolesOf(p.id).includes(query.role)) && (!query.verified || (query.verified === 'true') === !!p.is_verified) && matches(`${p.full_name} ${p.email} ${p.department}`, query.q));
  return list(rows.sort(byNewest()).map(userView), query);
}, { auth: 'admin' });
route('GET', '/admin/users/:id', ({ params }) => {
  const p = profileById(params.id) || fail(404, 'User not found');
  return res({
    ...userView(p), deletion_requested_at: p.deletion_requested_at || null,
    activity: { listings: db.marketplace_listings.filter((x) => x.seller_id === p.id).length, posts: db.posts.filter((x) => x.author_id === p.id).length, events: db.events.filter((x) => x.organizer_id === p.id).length, groups: db.study_group_members.filter((x) => x.student_id === p.id).length },
    verifications: db.verification_requests.filter((v) => v.student_id === p.id).sort(byNewest()),
    reports_against: db.reports.filter((r) => r.reported_user_id === p.id).sort(byNewest()),
    moderation_history: db.moderation_actions.filter((m) => m.target_id === p.id).sort(byNewest()),
  });
}, { auth: 'admin' });
route('PATCH', '/admin/users/:id/status', ({ me, params, body }) => {
  const p = profileById(params.id) || fail(404, 'User not found');
  const d = validateBody(body, { status: { required: true, in: ['active', 'suspended', 'deleted', 'banned'] }, reason: { max: 300 } });
  if (p.id === me.id) fail(403, 'You cannot change your own account status');
  if (rolesOf(p.id).includes('admin')) fail(403, 'Administrator accounts cannot be modified here');
  if (d.status !== 'active' && !d.reason) fail(422, 'Validation failed', [{ field: 'reason', message: 'A reason is required to suspend or ban an account' }]);
  p.status = d.status; p.updated_at = now();
  db.moderation_actions.push({ id: uid(), admin_id: me.id, report_id: null, action: d.status === 'active' ? 'restore_user' : d.status === 'banned' ? 'ban_user' : 'suspend_user', reason: d.reason || 'Account reactivated', target_type: 'user', target_id: p.id, created_at: now() });
  notify(p.id, 'system', d.status === 'active' ? 'Your account was reactivated' : `Your account was ${d.status}`, d.reason || 'Your account access has been restored.');
  save();
  return res(userView(p), { message: `Account ${d.status}` });
}, { auth: 'admin' });

/* ------------------------------- Admin: reports & moderation ------------------------------- */
const reportView = (r, detail) => ({ ...r, reporter: person(r.reporter_id), reported_user: r.reported_user_id ? person(r.reported_user_id) : null, content: preview(r.content_type, r.content_id), ...(detail ? { actions: db.moderation_actions.filter((m) => m.report_id === r.id).sort(byNewest()).map((m) => ({ ...m, admin: person(m.admin_id) })) } : {}) });
route('GET', '/admin/reports', ({ query }) => {
  const rows = db.reports.filter((r) => (!query.status || query.status === r.status) && (!query.content_type || r.content_type === query.content_type) && (!query.reason || r.reason === query.reason) && matches(`${r.details} ${profileById(r.reporter_id)?.full_name} ${profileById(r.reported_user_id)?.full_name}`, query.q));
  return list(rows.sort((a, b) => (a.status === 'open' ? -1 : 0) - (b.status === 'open' ? -1 : 0) || byNewest()(a, b)).map((r) => reportView(r)), query);
}, { auth: 'admin' });
route('GET', '/admin/reports/:id', ({ params }) => res(reportView(find('reports', params.id, 'Report'), true)), { auth: 'admin' });
route('POST', '/admin/reports', ({ me, body }) => {
  const d = validateBody(body, { content_type: { required: true, in: Object.keys(CONTENT), label: 'Content type' }, content_id: { required: true, label: 'Content' }, reason: { required: true }, details: { max: 1000 } });
  const pv = preview(d.content_type, d.content_id);
  if (!pv.exists) fail(404, 'The reported content no longer exists');
  if (pv.owner_id === me.id) fail(422, 'Validation failed', [{ field: 'content_id', message: 'You cannot report your own content' }]);
  if (db.reports.some((r) => r.reporter_id === me.id && r.content_id === d.content_id && r.status !== 'resolved' && r.status !== 'dismissed')) fail(409, 'You have already reported this content');
  const r = { id: uid(), reporter_id: me.id, reported_user_id: pv.owner_id, ...d, status: 'open', created_at: now(), updated_at: now() };
  db.reports.push(r);
  db.user_roles.filter((x) => x.role === 'admin').forEach((x) => notify(x.user_id, 'system', 'New report submitted', `${d.reason.replace(/_/g, ' ')} — ${d.content_type}`, r.id, 'report'));
  save();
  return created({ id: r.id, status: r.status }, 'Report submitted. Our moderators will review it.');
});
route('PATCH', '/admin/reports/:id', ({ params, body }) => { const r = find('reports', params.id, 'Report'); const d = validateBody(body, { status: { required: true, in: ['open', 'reviewing', 'resolved', 'dismissed'] } }); r.status = d.status; r.updated_at = now(); save(); return res(reportView(r, true), { message: 'Report updated' }); }, { auth: 'admin' });
route('GET', '/admin/moderation', ({ query }) => {
  const rows = db.moderation_actions.filter((m) => (!query.action || m.action === query.action) && matches(`${m.reason} ${profileById(m.admin_id)?.full_name}`, query.q));
  return list(rows.sort(byNewest()).map((m) => ({ ...m, admin: person(m.admin_id), target: m.target_type ? { type: m.target_type, ...preview(m.target_type, m.target_id) } : null })), query);
}, { auth: 'admin' });
route('POST', '/admin/moderation/actions', ({ me, body }) => {
  const d = validateBody(body, { action: { required: true, in: ['hide_content', 'remove_content', 'restore_content', 'warn_user', 'suspend_user', 'ban_user', 'dismiss'] }, reason: { required: true, min: 5, max: 500 }, report_id: {}, target_type: { in: Object.keys(CONTENT) }, target_id: {} });
  const report = d.report_id ? find('reports', d.report_id, 'Report') : null;
  const targetType = d.target_type || report?.content_type; const targetId = d.target_id || report?.content_id;
  const c = CONTENT[targetType]; const row = c && db[c.table].find((r) => r.id === targetId);
  if (d.action !== 'dismiss' && !row) fail(404, 'The target content no longer exists');
  const ownerId = row ? row[c.owner] : null;
  if (ownerId && rolesOf(ownerId).includes('admin') && d.action !== 'dismiss') fail(403, 'Administrator accounts cannot be moderated');
  // apply atomically (single synchronous block ≈ transaction)
  if (d.action === 'hide_content' || d.action === 'remove_content') row.status = c.hide;
  if (d.action === 'restore_content') row.status = c.show;
  if (d.action === 'suspend_user' || d.action === 'ban_user') { const u = profileById(ownerId); u.status = d.action === 'ban_user' ? 'banned' : 'suspended'; }
  if (d.action === 'warn_user') notify(ownerId, 'system', 'Official warning from moderators', d.reason, targetId, targetType);
  if (report) { report.status = d.action === 'dismiss' ? 'dismissed' : 'resolved'; report.updated_at = now(); }
  const act = { id: uid(), admin_id: me.id, report_id: report?.id || null, action: d.action, reason: d.reason, target_type: targetType || null, target_id: targetId || null, created_at: now() };
  db.moderation_actions.push(act);
  if (report && d.action !== 'dismiss') notify(report.reporter_id, 'system', 'Your report was reviewed', 'Thanks for helping keep Campus Life safe. Action has been taken.', report.id, 'report');
  save();
  return created({ ...act, admin: person(me.id) }, 'Moderation action recorded');
}, { auth: 'admin' });
