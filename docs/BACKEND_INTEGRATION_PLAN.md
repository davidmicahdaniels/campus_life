# Backend integration plan

Source: *Campus Life API Reference & Frontend Guide* (base URL `https://campus-life-backend-k2rd.onrender.com/api/v1`).
Check run: `node scripts/doc-conformance.cjs` (needs `npx vite --port 5199`). It runs the frontend's own API layer
and compares what the UI consumes with the documented responses. Result today: **14 failing checks**.

> The live backend could not be reached from the build sandbox (egress blocked), so nothing here was tested against
> real responses. Every finding compares the document to the frontend. Phase 0 below validates against the real server.

## 0. Status

Everything that can be built and verified without the live server is done.

| Phase | State |
|-------|-------|
| 1 Adapter layer | **Done** - `src/services/api/adapters.js`, applied centrally in `client.js` (responses, request bodies and query strings) |
| 2 Client behaviour | **Done** - 65s timeout, one retry for GET on network/502-504, 401 refresh-and-retry once, 429 message, "waking the server" banner, inactive-account 403 handler |
| 3 Auth and onboarding | **Done** - 403 "Profile not found" -> onboarding, verification merged from `/verification/me`, `user_id` for conversations, verification path without bucket, university picker only with real UUIDs (`VITE_UNIVERSITIES`) |
| 4 Admin side | **Done** - reports (content types, free-text reason), moderation actions (hide, remove, warn, suspend, dismiss), account status (active, suspended, deleted), documented filters only, reduced dashboard, "drafts not listed" notice |
| 5 Storage and forms | **Done** - `post-media`, `vendor-documents/<profile id>/`, auth-user-id folder for verification; fields the API has no column for (event cover, avatar, logos, categories, schedule...) are hidden in real mode; enums limited to documented values |
| 6 Tests and release | **Done** - `npm test`, `npm run check:live`, go-live checklist below |
| 0 Real server check | **Partly done** - the route check below ran against the live server (no login needed). The response-shape check (`npm run check:live`) still needs a Supabase access token, CORS and the university UUIDs |

### Tests
- `npm test` runs everything: 29 adapter unit tests, a production build, 51 end-to-end checks and a demo-mode smoke run.
- `scripts/integration-e2e.cjs` drives the app in real-API mode against `scripts/fake-backend.cjs`, a fake server that answers exactly as the reference documents. It covers onboarding on 403, profile create, token, verification merge, 401 retry, 429, request bodies, 29 user screens and 7 admin screens.
- `npm run check:live` (with `API_TOKEN=<supabase access_token>`) checks the real server against the same documented shapes. Run it first when the backend is reachable; paste the output back and the adapters can be adjusted in one place.

### Live route check (5 December 2026)
`npm run check:routes` asks the deployed backend whether each documented endpoint exists. It needs no login: 401 or 403 means the route exists, 404 "Route not found" means the server does not have it.

| Module | Routes on the live server |
|--------|---------------------------|
| Health, students, verification, dashboard, announcements, directory, notifications, marketplace, events, services, food vendors, accommodations, roommates, opportunities | all present |
| Admin | dashboard, users, verifications, announcements, directory present; **reports and moderation missing** |
| Study groups, organizations, vendors, community posts, conversations and messages | **missing (404 on every route)** |

So the document describes endpoints that the deployed server does not have yet. Until the backend is redeployed with them, the app shows "This feature is not available on the server yet." on those screens (`ApiError.unavailable`, covered by the end-to-end test) instead of a broken page. Run `npm run check:routes` again after each backend deploy; it exits 1 while any documented route is missing.

### Go-live checklist
1. Netlify/Vercel env: `VITE_USE_MOCK_API=false`, `VITE_API_BASE_URL=https://campus-life-backend-k2rd.onrender.com/api/v1`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_UNIVERSITIES=[{"id":"<uuid>","name":"..."}]`.
2. Backend: add the deployed origin (no trailing slash) to CORS.
3. Supabase Storage buckets with public read where needed: `marketplace-images`, `accommodation-images`, `post-media`, `organization-logos`; private: `verification-documents` (folder = auth user id) and `vendor-documents` (folder = profile id). Authenticated users need insert on their own folder.
4. Supabase Auth: site URL and redirect URLs for `/login` and `/reset-password`.
5. Run `npm run check:live`, then sign up a new user end to end (sign-up, email confirm, onboarding, verification upload) and an admin review.

### Known limits (document gaps, not code gaps)
- Hidden in real mode: event cover image, profile avatar, food/vendor images, study-group size/schedule/place, organization category, roommate title and gender, accommodation amenities.
- Admin: no draft/scheduled announcement list, no vendor-approval endpoint, no scheduling field (the API supports `published_at`; add a picker when wanted), no per-user activity or history.
- Public profile has no verified tick, stats or groups; seller listings are filtered client-side from the first 100 listings.
- Notification field names are unconfirmed; the adapter accepts the likely variants.
- Events "Organizing" tab filters the first 100 events client-side (no `mine` endpoint).

## 1. Verdict

The document is detailed and consistent enough to build against: endpoints, bodies, status codes, pagination and
error envelope all match what the client already does (`{success,message,data,meta}`, `errors[].field`, `meta.totalPages`,
Bearer token, one `api` client). **Not yet "plug in and go"**: about a dozen field names and four behaviours differ.
They are all small, mapped below, and best fixed in one adapter layer rather than across pages.

## 2. Mismatches (frontend expects -> document says)

### Blocking (login or core screens break)
| # | Area | Frontend today | Document | Fix |
|---|------|----------------|----------|-----|
| 1 | New user | `/students/me` **404** -> onboarding | **403** `Profile not found...`; other 403 = `Your account is not active` | In `AuthContext`, treat 403 as needs_profile when the message contains "Profile not found", otherwise blocked |
| 2 | Roles | `roles: ['admin']` strings | `/students/me` returns `[{id,user_id,role,created_at}]`; admin endpoints return strings | Normalise to strings once in `studentApi.me()` |
| 3 | Account state | `status`, `is_verified`, `verification_status` on the profile | `account_status`; no verification field on the profile | Map `account_status`; fetch `GET /verification/me` (or `/dashboard`.`verification_status`) after login and merge; derive `is_verified` |
| 4 | Universities | ids `uni-1..3` sent as `university_id` | UUID; unknown id = 400; **no universities endpoint** | Ask backend for the real UUIDs (or an endpoint); until then omit `university_id` (allowed, optional) |
| 5 | Verification upload | sends `verification-documents/<uid>/<uuid>.jpg` | path must start with **auth user id/** (bucket not in path) | Send `<auth_user_id>/<file>` |
| 6 | Messaging | `POST /conversations {participant_id}` | `{user_id}` | Rename |
| 7 | Admin dashboard | `totals, activity, content_breakdown, recent_*` | `{users{active,suspended,deleted,total}, pending_verifications, open_reports}` | Rebuild the admin dashboard on the 3 documented blocks; fill recent items from `/admin/verifications?status=pending` and `/admin/reports?status=open` |

### Field renames (UI shows blank or NaN)
| Frontend | Document | Where |
|----------|----------|-------|
| `likes_count`, `comments_count` | `like_count`, `comment_count` (like toggle returns `like_count`) | Community, Dashboard, PublicProfile |
| conversation `other_participant` / `participants` | documented, **missing in our shape** | Messages, `Misc.jsx` |
| `member_count` on study groups and organizations | documented, missing | cards, detail pages |
| `my_membership_status`, `my_role` | documented | join/leave buttons |
| `status` on users | `account_status` | admin users |
| images `string[]` vs `[{id,storage_path}]` | objects | marketplace, accommodation |

### Storage prefixes
| Use | Frontend bucket | Document |
|-----|-----------------|----------|
| Posts | `community-media/` | `post-media/` (else **422**) |
| Marketplace / accommodation / org logos | same names | ok |
| Vendor documents | `vendor-images/` | `vendor-documents/<profile id>/` (private) |
| Event images, avatars | `event-images/`, `student-avatars/` | not in the API (events/profiles take no image) - hide the uploader or keep local until added |

### Behaviour the client does not do yet
1. **401**: refresh the Supabase session and retry **once**, then sign out. Today it signs out immediately.
2. **Cold start**: free tier sleeps; first call can take 30-60s and fail once. Needs a long timeout, one retry, and a "waking the server" loading state.
3. **429**: friendly message plus short back-off (messages and reports: 30 per 15 min per IP).
4. **403 "not active"** -> blocked screen **and sign out** (delete-account flow too).

## 3. Gaps the document itself admits (cannot be built yet)
- Avatar upload (`avatar_path` is read-only).
- Admin list of draft or scheduled announcements.
- Approval flow for study-group and organization joins (joining is instant, so hide any "pending" UI).
- Vendor verification review has no admin endpoint (`/admin/...` only covers student verification).
- Notification object field names and unread-count shape are "to confirm"; our mock uses `is_read`, `reference_id`, `unread_count`.
- Group messaging, "near me" distance sort (we compute it client-side from latitude and longitude, which is fine).
- Admins can suspend other admins (backend behaviour; add a warning in the UI).
- `/students/:id` returns no `is_verified`, so the public verified tick cannot be shown.

## 4. Plan

**Phase 0 - confirm against the real server (half a day)**
1. Create `.env`: `VITE_USE_MOCK_API=false`, `VITE_API_BASE_URL=https://campus-life-backend-k2rd.onrender.com/api/v1`, plus the Supabase URL and anon key (without these there are no real tokens).
2. Send the deployed origin (`https://campus00life.netlify.app`, no trailing slash) to the backend for **CORS**; localhost:5173 is already allowed (our dev port is 5173 by default).
3. With a real token run `curl` for `/health`, `/students/me`, `/notifications`, `/notifications/unread-count`, one list per module. Save the JSON as fixtures in `scripts/fixtures/` and point `doc-conformance.cjs` at them.
4. Get from backend: university UUIDs, bucket names and policies (`verification-documents`, `marketplace-images`, `accommodation-images`, `post-media`, `organization-logos`, `vendor-documents`), and the admin test account.

**Phase 1 - adapter layer (1 day)** - new `src/services/api/adapters.js`, applied inside each `*Api.js`, so pages stay untouched:
`normalizeProfile`, `normalizeRoles`, `normalizePost` (`like_count` -> keep UI names), `normalizeConversation`, `normalizeAdminDashboard`, `normalizeImages`. Fixes items 2, 3 and all renames.

**Phase 2 - client behaviour (half a day)** - `client.js`: timeout (60s), single retry on network error or 502/503/504, 401 refresh-and-retry, 429 toast with `Retry-After`; wake-up banner in `FullScreenLoader` after 4s.

**Phase 3 - auth and onboarding (half a day)** - items 1, 3, 4, 5, 6; real Supabase sign-up with email confirmation; blocked screen signs out.

**Phase 4 - admin side (1 day)** - items 7; drop the draft-announcements list or label it "published only"; hide vendor-review controls.

**Phase 5 - storage (half a day)** - rename prefixes, vendor documents under `<profile id>/`, remove event/avatar uploaders until supported.

**Phase 6 - tests and release (1 day)** - run `doc-conformance.cjs` against fixtures (target 0 failing), then a manual pass per module with two accounts (student, admin); flip `VITE_USE_MOCK_API=false` on Netlify and keep the mock for demos behind an env flag.

## 5. Questions for the backend team
1. University UUIDs, or a `GET /universities`?
2. Exact notification and unread-count shapes (section 7 says to confirm).
3. Will `/students/me` return `verification_status` and `is_verified`? It saves a second call.
4. Will profile and public-profile responses carry `is_verified`?
5. Can the admin dashboard return recent items, or should we compose them from other endpoints?
6. Upload path format for images (`<prefix>/<auth user id>/<file>`?) so ownership can be checked.
7. Vendor-verification approval endpoint for admins.
8. Avatar: accept `avatar_path` on create and update.
