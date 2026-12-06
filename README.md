# Campus Life

React (Vite + Tailwind v4) front end for the Campus Life platform: a **student/vendor/org side** and a separate **admin side**, fully responsive with a light/dark toggle.

## Run

```bash
npm install
npm run dev       # http://localhost:5173
npm run build
```

Copy `.env.example` to `.env` to configure:

| Var | Purpose |
|---|---|
| `VITE_USE_MOCK_API` | `true` (default): in-browser mock backend persisted in localStorage. `false`: real HTTP calls |
| `VITE_API_BASE_URL` | Real API base, e.g. `https://api.example.com/api/v1` |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Real Supabase auth, storage and realtime (mock used when unset) |

## Demo accounts (mock mode, password `Password123!`)

`student@campus.edu`, `newbie@campus.edu` (needs onboarding), `vendor@campus.edu`, `club@campus.edu` (org admin), `admin@campus.edu` (use `/admin/login`).

## Structure

- `src/services/api/*Api.js` – one typed module per endpoint group over a single client (`client.js`) that unwraps the `{success,message,data,meta}` envelope and maps 422 `errors[]` to field errors. `mock/` mirrors the contract server-side (validation, ownership, roles, notifications, realtime).
- `src/services/supabase`, `services/realtime` – auth, storage (public + signed URLs), realtime messages/notifications.
- `src/features` – `CrudPage`, detail helpers, shared cards. `src/components` – UI kit, schema-driven `FormBuilder`, `ResourceList`/`FilterBar`, `DataTable`, charts, maps (Leaflet/OSM).
- `src/pages` – user pages; `src/pages/admin` – dashboard, users, verifications, reports, moderation log, announcements, directory.
- `src/constants/policy.js` – the open product decisions from the architecture doc (§20) in one place.

## Contract notes / assumptions

Everything uses the documented `/api/v1` endpoints. Gaps in the spec were filled with minimal assumptions, isolated in the `*Api.js` files: study-group/organization membership approval, admin vendor-verification review, university list (`UNIVERSITIES` in `constants/config.js`), query params such as `owner_id`, `author_id`, `lat/lng/radius_km`, and embedded person objects (`seller`, `organizer`, `owner`, …) in responses. Adjust these in one place if the backend differs.

## Design system

- **Font:** Plus Jakarta Sans (400/500/600/700). Headings 24–30px, body 15px.
- **Colour:** one brand blue `#08679f` on white and cool neutrals, deep ink text, functional status colours (green/amber/red). No gradients anywhere; dark mode uses a lightened blue on a deep blue-grey. All tokens live in `src/styles/index.css`.
- **Surfaces:** flat, hairline borders, no card shadows or blur. Cards are used for media (listings, accommodation, food) and form panels; announcements, events, opportunities, services, groups and organisations are ruled list rows.
- **Shape:** 6px controls, 8px panels, square-ish badges; avatars are the only circles.


## Connecting to the real backend

The app runs against an in-browser mock by default. To use the real API see `docs/BACKEND_INTEGRATION_PLAN.md` (checklist at the top) and `.env.example`.
Short version: set `VITE_USE_MOCK_API=false`, the API base URL, the Supabase URL and anon key, then run `npm test` and `npm run check:live`.

The deployed site reads its settings when it is built, so after changing any `VITE_` variable the site must be rebuilt and redeployed for the change to apply.
