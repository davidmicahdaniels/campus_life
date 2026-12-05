/**
 * Contract check: does what the frontend consumes match "Campus Life API Reference & Frontend Guide"?
 * Runs the frontend's own API layer (in mock mode) in a headless browser and compares each response
 * with the shapes documented in the reference. Every FAIL is a place where the frontend and the real
 * backend would disagree.   Usage: npx vite --port 5199 &  node scripts/doc-conformance.cjs
 */
const { chromium } = require('playwright');
const URL = process.env.APP_URL || 'http://localhost:5199';

// path template -> keys the documented object must carry (data item for lists)
const SPEC = [
  ['GET /students/me', ['id', 'auth_user_id', 'university_id', 'full_name', 'email', 'account_status', 'roles'], { rolesAre: 'objects' }],
  ['GET /verification/me', ['status']],
  ['GET /dashboard', ['student', 'verification_status', 'announcements', 'upcoming_events', 'marketplace_listings', 'community_posts', 'opportunities', 'notifications']],
  ['GET /announcements', ['id', 'author_id', 'title', 'content', 'priority', 'published_at', 'status', 'author'], { list: true }],
  ['GET /directory', ['id', 'name', 'category', 'latitude', 'longitude', 'address'], { list: true }],
  ['GET /notifications/unread-count', ['unread_count'], {}],
  ['GET /marketplace', ['id', 'title', 'category', 'listing_type', 'price', 'status', 'images', 'seller'], { list: true, imagesAre: 'objects' }],
  ['GET /events', ['id', 'title', 'venue', 'start_date', 'end_date', 'capacity', 'status', 'organizer', 'registered_count', 'spots_left'], { list: true }],
  ['GET /services', ['id', 'title', 'category', 'price', 'provider'], { list: true }],
  ['GET /food-vendors', ['id', 'business_name', 'location', 'opening_hours', 'owner'], { list: true }],
  ['GET /accommodations', ['id', 'title', 'address', 'rent', 'room_type', 'available_rooms', 'images', 'owner'], { list: true, imagesAre: 'objects' }],
  ['GET /roommates', ['id', 'preferred_location', 'budget', 'move_in_date', 'preferences', 'student'], { list: true }],
  ['GET /opportunities', ['id', 'title', 'opportunity_type', 'deadline', 'application_url', 'publisher'], { list: true }],
  ['GET /study-groups', ['id', 'name', 'subject', 'description', 'member_count', 'creator'], { list: true }],
  ['GET /organizations', ['id', 'name', 'description', 'logo_path', 'member_count', 'creator'], { list: true }],
  ['GET /vendors', ['id', 'business_name', 'category', 'location', 'verification_status'], { list: true }],
  ['GET /posts', ['id', 'content', 'created_at', 'author', 'media', 'like_count', 'comment_count', 'liked_by_me'], { list: true }],
  ['GET /conversations', ['id', 'created_at', 'participants', 'other_participant', 'last_message'], { list: true }],
  ['GET /admin/dashboard', ['users', 'pending_verifications', 'open_reports'], { as: 'admin' }],
  ['GET /admin/users', ['id', 'full_name', 'email', 'account_status', 'roles'], { list: true, as: 'admin', rolesAre: 'strings' }],
  ['GET /admin/verifications', ['id', 'student_id', 'document_path', 'status', 'student'], { list: true, as: 'admin' }],
  ['GET /admin/reports', ['id', 'content_type', 'reason', 'status', 'reporter'], { list: true, as: 'admin' }],
];
const BODY_CHECKS = [
  ['POST /conversations body uses documented field', { send: { user_id: 'x' } }],
];

(async () => {
  const br = await chromium.launch();
  const p = await (await br.newContext()).newPage();
  await p.goto(URL + '/login');
  const results = [];
  for (const as of ['student', 'admin']) {
    const email = as === 'admin' ? 'admin@campus.edu' : 'student@campus.edu';
    const out = await p.evaluate(async ({ email, spec, as }) => {
      const auth = await import('/src/services/supabase/auth.js');
      const { api } = await import('/src/services/api/client.js');
      await auth.signOut().catch(() => {});
      await auth.signIn({ email, password: 'Password123!' });
      const res = [];
      for (const [label, keys, opt = {}] of spec) {
        if ((opt.as || 'student') !== as) continue;
        const path = label.split(' ')[1];
        try {
          const r = await api.get(path, opt.list ? { limit: 3 } : undefined);
          let d = r.data; const meta = r.meta;
          if (opt.list) { if (!Array.isArray(d)) { res.push({ label, fail: 'data is not an array' }); continue; } d = d[0]; }
          if (!d) { res.push({ label, skip: 'no seed rows' }); continue; }
          const missing = keys.filter((k) => !(k in d));
          const extra = [];
          if (opt.rolesAre && Array.isArray(d.roles)) { const isObj = typeof d.roles[0] === 'object'; if ((opt.rolesAre === 'objects') !== isObj) extra.push(`roles should be ${opt.rolesAre}`); }
          if (opt.imagesAre && Array.isArray(d.images) && d.images.length && typeof d.images[0] !== 'object') extra.push('images should be [{id, storage_path}]');
          if (opt.list && !(meta && meta.page && meta.limit != null && meta.total != null && meta.totalPages != null)) extra.push('meta missing page/limit/total/totalPages');
          res.push({ label, missing, extra });
        } catch (e) { res.push({ label, fail: e.message }); }
      }
      return res;
    }, { email, spec: SPEC, as });
    results.push(...out);
  }
  // behaviours that are not shape-only
  const beh = await p.evaluate(async () => {
    const out = [];
    const auth = await import('/src/services/supabase/auth.js');
    const { api } = await import('/src/services/api/client.js');
    const src = async (f) => (await fetch(f)).text();
    const msgs = await src('/src/services/api/messagesApi.js');
    out.push(['POST /conversations sends { user_id }', /user_id/.test(msgs) && !/participant_id/.test(msgs)]);
    const comm = await src('/src/pages/community/Community.jsx');
    out.push(['post like/comment counts read like_count / comment_count', /\.like_count/.test(comm)]);
    const ctx = await src('/src/context/AuthContext.jsx');
    out.push(['no-profile (403 "Profile not found") routes to onboarding', /403[^\n]*Profile not found|Profile not found/.test(ctx)]);
    out.push(['401 -> refresh session and retry once', /refreshSession|retry/i.test(await src('/src/services/api/client.js'))]);
    out.push(['429 handled with a friendly message', /429/.test(await src('/src/services/api/client.js'))]);
    out.push(['long timeout / retry for cold start', /AbortController|timeout/i.test(await src('/src/services/api/client.js'))]);
    const cfg = await src('/src/constants/config.js');
    out.push(['university ids are UUIDs (not "uni-1")', !/id: ['"]uni-1['"]/.test(cfg)]);
    return out;
  });
  let fails = 0;
  console.log('\nSHAPE CHECKS (frontend data vs documented response)');
  for (const r of results) {
    const bad = r.fail || (r.missing && r.missing.length) || (r.extra && r.extra.length);
    if (r.skip) { console.log('  SKIP', r.label, '-', r.skip); continue; }
    if (bad) fails++;
    console.log(' ', bad ? 'FAIL' : 'ok  ', r.label, r.fail ? '- ' + r.fail : [r.missing?.length ? 'missing: ' + r.missing.join(', ') : '', ...(r.extra || [])].filter(Boolean).join(' | '));
  }
  console.log('\nBEHAVIOUR CHECKS');
  for (const [l, ok] of beh) { if (!ok) fails++; console.log(' ', ok ? 'ok  ' : 'FAIL', l); }
  console.log(`\n${fails} failing checks`);
  await br.close();
  process.exit(fails ? 1 : 0);
})();
