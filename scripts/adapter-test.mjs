// Unit test: documented backend payloads -> UI shapes.   node scripts/adapter-test.mjs
import assert from 'node:assert/strict';
import { adaptResponse, adaptRequest, adaptQuery, normalizeAdminDashboard, isUuid } from '../src/services/api/adapters.js';

const env = (data, meta = null) => ({ success: true, message: 'ok', data, meta });
let n = 0; const t = (name, fn) => { fn(); n += 1; console.log('  ok  ', name); };

t('profile: roles objects -> strings, account_status -> status', () => {
  const r = adaptResponse('GET', '/students/me', env({ id: 'a', account_status: 'active', roles: [{ id: '1', user_id: 'a', role: 'admin', created_at: 'x' }] })).data;
  assert.deepEqual(r.roles, ['admin']); assert.equal(r.status, 'active');
});
t('admin users: roles already strings stay strings', () => {
  const r = adaptResponse('GET', '/admin/users', env([{ id: 'a', account_status: 'suspended', roles: ['student', 'admin'] }])).data[0];
  assert.deepEqual(r.roles, ['student', 'admin']); assert.equal(r.status, 'suspended');
});
t('posts: like_count/comment_count + media objects', () => {
  const r = adaptResponse('GET', '/posts', env([{ id: 'p', like_count: 12, comment_count: 3, media: [{ id: 'm', storage_path: 'post-media/a.jpg' }] }])).data[0];
  assert.equal(r.likes_count, 12); assert.equal(r.comments_count, 3); assert.deepEqual(r.media, ['post-media/a.jpg']);
});
t('like toggle response', () => assert.equal(adaptResponse('POST', '/posts/p/like', env({ liked: true, like_count: 5 })).data.likes_count, 5));
t('marketplace/accommodation images objects -> paths', () => {
  assert.deepEqual(adaptResponse('GET', '/marketplace/abc', env({ id: 'abc', images: [{ id: 'i', storage_path: 'marketplace-images/x.jpg' }] })).data.images, ['marketplace-images/x.jpg']);
  assert.deepEqual(adaptResponse('GET', '/accommodations', env([{ id: 'a', images: [] }])).data[0].images, []);
});
t('study group: member_count, my_membership_status, creator', () => {
  const g = adaptResponse('GET', '/study-groups/g', env({ id: 'g', member_count: 4, my_membership_status: 'active', creator: { id: 'u1' } })).data;
  assert.equal(g.members_count, 4); assert.equal(g.my_membership.status, 'active'); assert.equal(g.creator_id, 'u1');
  assert.equal(adaptResponse('GET', '/study-groups', env([{ id: 'g', member_count: 1, my_membership_status: null }])).data[0].my_membership, null);
});
t('organization: my_role + member_count + creator', () => {
  const o = adaptResponse('GET', '/organizations/o', env({ id: 'o', member_count: 9, my_role: 'admin', my_membership_status: 'active', creator: { id: 'u2' } })).data;
  assert.equal(o.members_count, 9); assert.equal(o.my_membership.role, 'admin'); assert.equal(o.created_by, 'u2');
});
t('member list rows', () => {
  const m = adaptResponse('GET', '/study-groups/g/members', env([{ student: { id: 's1', full_name: 'A' }, membership_status: 'active', is_creator: true, joined_at: 'x' }])).data[0];
  assert.equal(m.id, 's1'); assert.equal(m.role, 'creator');
});
t('conversation: other_participant -> participant', () => {
  const c = adaptResponse('GET', '/conversations', env([{ id: 'c', participants: [{ id: 'a' }, { id: 'b' }], other_participant: { id: 'b' }, last_message: null }])).data[0];
  assert.equal(c.participant.id, 'b');
});
t('verification: document_path regains bucket for signing', () => {
  const v = adaptResponse('GET', '/verification/me', env({ status: 'pending', document_path: 'uid/x.jpg' })).data;
  assert.equal(v.request.document_path, 'verification-documents/uid/x.jpg'); assert.equal(v.status, 'pending'); assert.equal(v.history.length, 1);
  const none = adaptResponse('GET', '/verification/me', env({ status: 'not_submitted' })).data;
  assert.equal(none.status, 'none'); assert.equal(none.request, null);
});
t('dashboard previews normalised', () => {
  const d = adaptResponse('GET', '/dashboard', env({ community_posts: [{ like_count: 2, comment_count: 1 }], marketplace_listings: [{ images: [{ storage_path: 'a' }] }] })).data;
  assert.equal(d.community_posts[0].likes_count, 2); assert.deepEqual(d.marketplace_listings[0].images, ['a']);
});
t('admin dashboard: documented counts -> UI totals, limited flag', () => {
  const d = normalizeAdminDashboard({ users: { active: 8, suspended: 1, deleted: 0, total: 9 }, pending_verifications: 3, open_reports: 2 }, { pending: [{ id: 'v' }], reports: [] });
  assert.equal(d.limited, true); assert.equal(d.totals.users, 9); assert.equal(d.totals.pending_verifications, 3); assert.equal(d.recent_verifications.length, 1);
});
t('request: verification path loses the bucket prefix', () => {
  assert.equal(adaptRequest('POST', '/verification', { document_path: 'verification-documents/uid/x.jpg' }, { mock: false }).document_path, 'uid/x.jpg');
});
t('request: non-UUID university_id dropped for real backend, kept for mock', () => {
  assert.equal('university_id' in adaptRequest('POST', '/students/profile', { full_name: 'A', university_id: 'uni-1' }, { mock: false }), false);
  assert.equal(adaptRequest('POST', '/students/profile', { university_id: 'uni-1' }, { mock: true }).university_id, 'uni-1');
  const id = '3f2b8c1e-5d4a-4b6f-9a1c-2e7d8f0a1b2c'; assert.ok(isUuid(id));
  assert.equal(adaptRequest('POST', '/students/profile', { university_id: id }, { mock: false }).university_id, id);
});
t('unknown paths and empty bodies pass through', () => {
  const j = env({ x: 1 }); assert.equal(adaptResponse('GET', '/events', j), j);
  assert.equal(adaptResponse('GET', '/x', { success: true, data: null }).data, null);
});

const real = { mock: false };
t('query: UI search box q -> documented `search`, unknown filters dropped', () => {
  const r = adaptQuery('/marketplace', { q: 'laptop', category: 'Electronics', foo: 'x', page: 2, limit: 8 }, real);
  assert.deepEqual(r.query, { search: 'laptop', category: 'Electronics', page: 2, limit: 8 }); assert.equal(r.path, '/marketplace');
});
t('query: directory / food-vendor search use their /search route with q', () => {
  assert.deepEqual(adaptQuery('/directory', { q: 'lib', category: 'Study' }, real), { path: '/directory/search', query: { q: 'lib', category: 'Study' } });
  assert.deepEqual(adaptQuery('/directory', { category: 'Study' }, real), { path: '/directory', query: { category: 'Study' } });
  assert.equal(adaptQuery('/food-vendors', { q: 'rice' }, real).path, '/food-vendors/search');
});
t('query: opportunities type/open mapping', () => {
  assert.deepEqual(adaptQuery('/opportunities', { opportunity_type: 'job', open: 'false', q: 'x' }, real).query, { type: 'job', include_expired: 'true', search: 'x' });
});
t('query: status vocabulary (accommodation available -> active; accommodation sort=distance dropped)', () => {
  assert.equal(adaptQuery('/accommodations', { status: 'available', sort: 'distance' }, real).query.status, 'active');
  assert.equal('sort' in adaptQuery('/accommodations', { sort: 'distance' }, real).query, false);
});
t('query: admin lists keep only documented filters', () => {
  assert.deepEqual(adaptQuery('/admin/users', { q: 'amy', status: 'active', role: 'admin', verified: 'true' }, real).query, { search: 'amy', status: 'active' });
  assert.deepEqual(adaptQuery('/admin/reports', { status: 'open', reason: 'spam', q: 'x', content_type: 'post' }, real).query, { status: 'open', content_type: 'post' });
});
t('query: mock mode is untouched', () => { const q = { q: 'x', foo: 1 }; assert.equal(adaptQuery('/marketplace', q, { mock: true }).query, q); });
t('request: documented statuses, ISO dates, hours text, condition', () => {
  assert.equal(adaptRequest('PATCH', '/roommates/1', { status: 'open' }, real).status, 'active');
  assert.equal(adaptRequest('PATCH', '/study-groups/1', { status: 'closed' }, real).status, 'archived');
  assert.equal(adaptRequest('POST', '/opportunities', { deadline: '2027-03-01' }, real).deadline, '2027-03-01T23:59:00.000Z');
  assert.equal(adaptRequest('POST', '/opportunities', { deadline: '' }, real).deadline, null);
  assert.equal(adaptRequest('POST', '/food-vendors', { opening_hours: { mon: '08:00-18:00', tue: 'closed' } }, real).opening_hours, 'Mon 08:00-18:00');
  assert.equal(adaptRequest('PATCH', '/marketplace/1/status', { status: 'rented' }, real).status, 'sold');
  assert.equal(adaptRequest('POST', '/marketplace', { condition: 'like_new' }, real).condition, 'used');
});
t('request: report -> documented content_type + free-text reason', () => {
  const b = adaptRequest('POST', '/admin/reports', { content_type: 'listing', content_id: 'x', reason: 'scam_or_fraud', details: 'Asked for deposit' }, real);
  assert.equal(b.content_type, 'marketplace_listing'); assert.equal(b.reason, 'Scam or fraud: Asked for deposit'); assert.equal('details' in b, false);
});
t('request: user status change sends only { status }', () => assert.deepEqual(adaptRequest('PATCH', '/admin/users/1/status', { status: 'suspended', reason: 'x' }, real), { status: 'suspended' }));
t('response: status vocabulary reversed for the UI', () => {
  assert.equal(adaptResponse('GET', '/accommodations', env([{ id: 'a', status: 'active', images: [] }]), real).data[0].status, 'available');
  assert.equal(adaptResponse('GET', '/opportunities', env([{ id: 'o', status: 'published' }]), real).data[0].status, 'active');
  assert.equal(adaptResponse('GET', '/study-groups/g', env({ id: 'g', status: 'archived', member_count: 1 }), real).data.status, 'closed');
});
t('response: roommate without title gets a readable one', () => assert.match(adaptResponse('GET', '/roommates/r', env({ id: 'r', preferred_location: 'Unity', status: 'active', student: { id: 's' } }), real).data.title, /Unity/));
t('response: reports/moderation shapes for the admin screens', () => {
  const r = adaptResponse('GET', '/admin/reports', env([{ id: 'r', content_type: 'marketplace_listing', content_id: 'abcdef123456', reason: 'Spam', status: 'open' }]), real).data[0];
  assert.equal(r.content_type, 'listing'); assert.equal(r.content.exists, true);
  const m2 = adaptResponse('GET', '/admin/moderation', env([{ id: 'a', action: 'hide_content', report: { content_type: 'post', status: 'resolved' } }]), real).data[0];
  assert.equal(m2.target.type, 'post');
});
t('response: notifications + unread count tolerate field variants', () => {
  assert.equal(adaptResponse('GET', '/notifications', env([{ id: 'n', read_at: 'x' }]), real).data[0].is_read, true);
  assert.equal(adaptResponse('GET', '/notifications/unread-count', env({ count: 4 }), real).data.unread_count, 4);
});
t('response: vendor approved -> verified', () => assert.equal(adaptResponse('GET', '/vendors/v', env({ id: 'v', verification_status: 'approved' }), real).data.verification_status, 'verified'));
t('response: a page of messages is shown oldest first', () => {
  const page = adaptResponse('GET', '/conversations/c1/messages', env([{ id: 'b', content: 'second', created_at: '2026-01-02T10:00:00Z' }, { id: 'a', content: 'first', created_at: '2026-01-02T09:00:00Z' }]), real).data;
  assert.deepEqual(page.map((x) => x.id), ['a', 'b']);
});
t('response: a single message is left alone', () => assert.equal(adaptResponse('GET', '/messages/m1', env({ id: 'm1', content: 'hi' }), real).data.id, 'm1'));
t('response: group chat messages are shown oldest first', () => {
  const page = adaptResponse('GET', '/study-groups/g1/messages', env([{ id: 'b', created_at: '2026-01-02T10:00:00Z' }, { id: 'a', created_at: '2026-01-02T09:00:00Z' }]), real).data;
  assert.deepEqual(page.map((x) => x.id), ['a', 'b']);
});
console.log(`\n${n} adapter tests passed`);
