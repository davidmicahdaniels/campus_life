/** A fake backend that answers exactly as the Campus Life API Reference documents (shapes, names, status values). */
const iso = (d = 0) => new Date(Date.now() + d * 864e5).toISOString();
const U = (id, n, extra = {}) => ({ id, full_name: n, avatar_path: null, ...extra });
const ME = { id: 'p1', auth_user_id: 'u-student', university_id: null, full_name: 'Amara Okafor', email: 'student@campus.edu', phone: null, avatar_path: null, department: 'Computer Science', faculty: 'Science', level: '300', bio: null, account_status: 'active', roles: [{ id: 'r1', user_id: 'p1', role: 'student', created_at: iso(-9) }], created_at: iso(-9), updated_at: iso(-9) };
const ADMIN = { ...ME, id: 'p9', auth_user_id: 'u-admin', full_name: 'Ada Admin', email: 'admin@campus.edu', roles: [{ id: 'r2', user_id: 'p9', role: 'admin', created_at: iso(-9) }] };
const person = U('p2', 'Tunde Bello', { department: 'Physics', faculty: 'Science', level: '200' });
const base = { id: '11111111-1111-4111-8111-111111111111', created_at: iso(-2), updated_at: iso(-1) };
const SAMPLE = {
  announcements: { ...base, author_id: 'p9', university_id: null, title: 'Library hours extended', content: 'The library now closes at 10pm.', priority: 'high', published_at: iso(-1), status: 'published', author: U('p9', 'Ada Admin') },
  directory: { ...base, university_id: null, name: 'Main Library', category: 'Study', description: 'Open 8am to 10pm', latitude: 7.44, longitude: 3.9, address: 'Main Road' },
  marketplace: { ...base, title: 'HP EliteBook Laptop', description: 'Good condition', category: 'Electronics', listing_type: 'sale', price: 180000, condition: 'used', status: 'active', images: [{ id: 'i1', storage_path: 'marketplace-images/laptop-1.jpg' }], seller: U('p2', 'Tunde Bello') },
  events: { ...base, title: 'Tech Meetup', description: 'Networking night', venue: 'Main Hall', start_date: iso(5), end_date: iso(5.1), capacity: 100, status: 'published', organizer: U('p2', 'Tunde Bello'), registered_count: 40, spots_left: 60, is_registered: false },
  services: { ...base, title: 'Calculus tutoring', description: 'Hourly', category: 'Tutoring', price: 3000, status: 'active', provider: U('p2', 'Tunde Bello') },
  'food-vendors': { ...base, business_name: 'Mama Put', description: 'Jollof', location: 'SUB Stall 4', latitude: 7.44, longitude: 3.9, opening_hours: 'Mon-Fri 8am-6pm', status: 'active', owner: U('p2', 'Tunde Bello') },
  accommodations: { ...base, title: 'Self-contained room', address: '12 Unity Road', description: 'Water and light', rent: 150000, room_type: 'Self-contained', available_rooms: 2, latitude: 7.4443, longitude: 3.9, status: 'active', images: [{ id: 'i2', storage_path: 'accommodation-images/room-1.jpg' }], owner: U('p2', 'Tunde Bello') },
  roommates: { ...base, preferred_location: 'Near campus', budget: 120000, move_in_date: iso(30), preferences: 'Quiet and tidy', status: 'active', student: person },
  opportunities: { ...base, title: 'Tech Internship 2027', description: 'Summer internship', opportunity_type: 'internship', deadline: iso(40), application_url: 'https://example.com/apply', status: 'published', publisher: U('p2', 'Tunde Bello') },
  'study-groups': { ...base, name: 'CSC 301 Crew', subject: 'Algorithms', description: 'Weekly sessions', status: 'active', member_count: 4, creator: U('p2', 'Tunde Bello'), my_membership_status: null },
  organizations: { ...base, name: 'Photography Society', description: 'Shoots and walks', logo_path: null, status: 'active', member_count: 12, creator: U('p2', 'Tunde Bello'), my_role: null, my_membership_status: null },
  vendors: { ...base, business_name: 'PrintHub', description: 'Printing', category: 'Printing', location: 'Gate 2', verification_status: 'approved', owner: U('p2', 'Tunde Bello') },
  posts: { ...base, content: 'Hello campus', author: U('p2', 'Tunde Bello'), media: [{ id: 'm1', storage_path: 'post-media/a.jpg' }], like_count: 12, comment_count: 3, liked_by_me: false },
  conversations: { id: 'c1', created_at: iso(-1), participants: [U('p1', 'Amara Okafor'), U('p2', 'Tunde Bello')], other_participant: U('p2', 'Tunde Bello'), last_message: { id: 'm1', conversation_id: 'c1', sender_id: 'p2', content: 'Hi', created_at: iso(-0.1), updated_at: iso(-0.1) } },
  notifications: { id: 'n1', user_id: 'p1', title: 'Verification approved', message: 'You are verified', type: 'verification', reference_id: 'v1', is_read: false, created_at: iso(-1) },
  'admin/users': { id: 'p2', full_name: 'Tunde Bello', email: 'tunde@campus.edu', department: 'Physics', level: '200', university_id: null, account_status: 'active', created_at: iso(-8), roles: ['student'] },
  'admin/verifications': { id: 'v1', student_id: 'p2', document_path: 'u2/id.jpg', status: 'pending', reviewed_by: null, reviewed_at: null, review_note: null, created_at: iso(-1), updated_at: iso(-1), student: { id: 'p2', full_name: 'Tunde Bello', email: 'tunde@campus.edu', department: 'Physics', level: '200', university_id: null } },
  'admin/reports': { id: 'r1', content_type: 'marketplace_listing', content_id: '22222222-2222-4222-8222-222222222222', reason: 'Spam: links in this listing', status: 'open', created_at: iso(-1), reporter: { id: 'p2', full_name: 'Tunde Bello', email: 't@c.edu', avatar_path: null }, reported_user: { id: 'p3', full_name: 'Sam Spam', email: 's@c.edu', avatar_path: null }, _count: { actions: 0 } },
  'admin/moderation': { id: 'a1', admin: U('p9', 'Ada Admin'), action: 'hide_content', reason: 'Spam', created_at: iso(-1), report: { id: 'r1', content_type: 'marketplace_listing', status: 'resolved' } },
};
const meta = (n) => ({ page: 1, limit: 20, total: n, totalPages: 1 });
const ok = (data, m = null, status = 200) => ({ status, body: { success: true, message: 'ok', data, meta: m } });
const err = (status, message, errors) => ({ status, body: { success: false, message, ...(errors ? { errors } : {}) } });

/** handler(method, path, query, body, ctx) -> { status, body }. ctx: { admin, profile } */
function handle(m, path, query, body, ctx = {}) {
  const me = ctx.admin ? ADMIN : ME;
  if (path === '/students/me') return ctx.profile === false ? err(403, 'Profile not found. Please complete your profile first.') : ok(me);
  if (path === '/students/profile' && m === 'POST') return ok(me, null, 201);
  if (path.startsWith('/students/')) return ok({ id: 'p2', full_name: 'Tunde Bello', avatar_path: null, department: 'Physics', faculty: 'Science', level: '200', bio: 'Hi' });
  if (path === '/verification/me') return ok({ status: ctx.admin ? 'not_submitted' : 'approved' });
  if (path === '/dashboard') return ok({ student: me, verification_status: 'approved', announcements: [SAMPLE.announcements], upcoming_events: [SAMPLE.events], marketplace_listings: [SAMPLE.marketplace], community_posts: [SAMPLE.posts], opportunities: [SAMPLE.opportunities], notifications: { unread_count: 2 } });
  if (path === '/notifications/unread-count') return ok({ unread_count: 2 });
  if (path === '/notifications/preferences') return ok([{ notification_type: 'verification', enabled: true }]);
  if (path === '/admin/dashboard') return ok({ users: { active: 8, suspended: 1, deleted: 0, total: 9 }, pending_verifications: 1, open_reports: 1 });
  if (path === '/events/my-registrations') return ok([{ registration_status: 'registered', created_at: iso(-1), event: { id: SAMPLE.events.id, title: 'Tech Meetup', venue: 'Main Hall', start_date: iso(5), end_date: iso(5.1), status: 'published' } }], meta(1));
  const segs = path.split('/').filter(Boolean);
  let key = segs[0] === 'admin' ? `admin/${segs[1]}` : segs[0];
  if (key === 'posts' && segs[2] === 'comments') return m === 'POST' ? ok({ id: 'c9', post_id: 'x', content: 'hi', created_at: iso(), author: U('p1', 'Amara Okafor') }, null, 201) : ok([{ id: 'c1', post_id: 'x', content: 'Nice', created_at: iso(-1), author: person }], meta(1));
  if (key === 'conversations' && segs[2] === 'messages') return ok([{ id: 'm1', conversation_id: 'c1', sender_id: 'p2', content: 'Hi', created_at: iso(-0.1), updated_at: iso(-0.1) }], meta(1));
  if (/members$/.test(path)) return ok([{ student: person, membership_status: 'active', is_creator: true, joined_at: iso(-1), role: 'admin' }], meta(1));
  if (/registrations$/.test(path)) return ok([{ registration_status: 'registered', student: person }], meta(1));
  if (path === '/directory/search' || path === '/food-vendors/search') key = segs[0];
  const sample = SAMPLE[key];
  if (!sample) return ok([], meta(0));
  const isDetail = segs.length === (segs[0] === 'admin' ? 3 : 2) && !['mine', 'me', 'search'].includes(segs[segs.length - 1]);
  if (isDetail) return ok(key === 'admin/verifications' ? { ...sample, document_url: null } : key === 'admin/reports' ? { ...sample, actions: [] } : sample);
  if (m !== 'GET') return ok(sample, null, 201);
  return ok([sample], meta(1));
}
module.exports = { handle, ME, ADMIN, SAMPLE, ok, err };
