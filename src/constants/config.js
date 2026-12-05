const env = import.meta.env;

export const CONFIG = {
  apiBaseUrl: (env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1').replace(/\/$/, ''),
  useMockApi: String(env.VITE_USE_MOCK_API ?? 'true') !== 'false',
  supabaseUrl: env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY || '',
  mapProvider: env.VITE_MAP_PROVIDER || 'osm',
  defaultUniversityId: env.VITE_DEFAULT_UNIVERSITY_ID || 'uni-1',
};

export const USE_SUPABASE = Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);

/**
 * Open decision #8 (section 20): which universities are in the first release?
 * Until agreed, the registration form reads this list. Replace with an API source when one exists.
 */
const fromEnv = (() => { try { const v = JSON.parse(env.VITE_UNIVERSITIES || 'null'); return Array.isArray(v) && v.length ? v : null; } catch { return null; } })();
/** Real backend: set VITE_UNIVERSITIES='[{"id":"<uuid>","name":"..."}]' (the API has no universities endpoint). */
export const UNIVERSITIES = fromEnv || [
  { id: 'uni-1', name: 'University of Lagos', location: 'Akoka, Lagos', country: 'Nigeria', center: [6.5178, 3.3984] },
  { id: 'uni-2', name: 'University of Ibadan', location: 'Ibadan, Oyo', country: 'Nigeria', center: [7.3775, 3.9470] },
  { id: 'uni-3', name: 'Covenant University', location: 'Ota, Ogun', country: 'Nigeria', center: [6.6718, 3.1581] },
];
/** The picker is only meaningful when ids are ones the backend accepts (UUIDs) or the in-browser mock is on. */
export const UNIVERSITY_PICKER = Boolean(fromEnv) || CONFIG.useMockApi;
export const getUniversity = (id) => UNIVERSITIES.find((u) => u.id === id) || UNIVERSITIES[0];

export const CURRENCY = { symbol: '₦', code: 'NGN', locale: 'en-NG' };
