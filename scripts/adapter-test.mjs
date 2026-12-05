// Unit test: documented backend payloads -> UI shapes.   node scripts/adapter-test.mjs
import assert from 'node:assert/strict';
import { adaptResponse, adaptRequest, normalizeAdminDashboard, isUuid } from '../src/services/api/adapters.js';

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
  assert.equal(adaptResponse('GET', '/verification/me', env({ status: 'pending', document_path: 'uid/x.jpg' })).data.document_path, 'verification-documents/uid/x.jpg');
  assert.equal(adaptResponse('GET', '/verification/me', env({ status: 'not_submitted' })).data.status, 'not_submitted');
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
console.log(`\n${n} adapter tests passed`);
