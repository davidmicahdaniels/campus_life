/**
 * Auth service. Real Supabase Auth when VITE_SUPABASE_* are set; otherwise a localStorage mock with the same surface.
 * Session shape: { access_token, user: { id, email, email_confirmed } }
 */
import { USE_SUPABASE } from '../../constants/config';
import { getSupabase } from './client';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../api/mock/accounts';

const norm = (s) => s && ({ access_token: s.access_token, user: { id: s.user.id, email: s.user.email, email_confirmed: Boolean(s.user.email_confirmed_at ?? s.user.email_confirmed) } });

/* ------------------------------- mock provider ------------------------------- */
const USERS_KEY = 'cl_mock_auth_users';
const SESSION_KEY = 'cl_mock_auth_session';
const listeners = new Set();
const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };
const mockUsers = () => {
  const stored = read(USERS_KEY, null);
  if (stored) return stored;
  const seeded = DEMO_ACCOUNTS.map((a) => ({ id: a.id, email: a.email, password: DEMO_PASSWORD, email_confirmed: true }));
  localStorage.setItem(USERS_KEY, JSON.stringify(seeded));
  return seeded;
};
const emit = (s) => listeners.forEach((fn) => fn(s));
const mockSession = () => read(SESSION_KEY, null);
const authErr = (message) => Object.assign(new Error(message), { isAuthError: true });
const setMockSession = (u) => {
  const s = u ? { access_token: `mock.${u.id}`, user: { id: u.id, email: u.email, email_confirmed: u.email_confirmed } } : null;
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s)); else localStorage.removeItem(SESSION_KEY);
  emit(s);
  return s;
};

const mock = {
  async getSession() { return mockSession(); },
  async signUp({ email, password }) {
    const users = mockUsers();
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw authErr('An account with this email already exists');
    const u = { id: `u-${crypto.randomUUID().slice(0, 8)}`, email, password, email_confirmed: false };
    localStorage.setItem(USERS_KEY, JSON.stringify([...users, u]));
    return { needsConfirmation: true, email };
  },
  async signIn({ email, password }) {
    const u = mockUsers().find((x) => x.email.toLowerCase() === email.toLowerCase());
    if (!u || u.password !== password) throw authErr('Invalid email or password');
    if (!u.email_confirmed) throw authErr('Email not confirmed. Check your inbox for the verification link.');
    return setMockSession(u);
  },
  async refreshSession() { return mockSession(); },
  async signOut() { setMockSession(null); },
  async resetPassword(email) {
    const u = mockUsers().find((x) => x.email.toLowerCase() === email.toLowerCase());
    if (u) sessionStorage.setItem('cl_mock_recovery', u.id);
    return true;
  },
  async updatePassword(password) {
    const id = sessionStorage.getItem('cl_mock_recovery') || mockSession()?.user.id;
    if (!id) throw authErr('Recovery link expired. Request a new one.');
    localStorage.setItem(USERS_KEY, JSON.stringify(mockUsers().map((u) => (u.id === id ? { ...u, password } : u))));
    sessionStorage.removeItem('cl_mock_recovery');
    return true;
  },
  async resendConfirmation() { return true; },
  /** Demo-only: simulates clicking the link in the verification email. */
  async confirmMockEmail(email) {
    localStorage.setItem(USERS_KEY, JSON.stringify(mockUsers().map((u) => (u.email.toLowerCase() === email.toLowerCase() ? { ...u, email_confirmed: true } : u))));
    return true;
  },
};

/* ------------------------------- Supabase provider ------------------------------- */
const real = {
  async getSession() { const sb = await getSupabase(); const { data } = await sb.auth.getSession(); return norm(data.session); },
  async signUp({ email, password, fullName }) {
    const sb = await getSupabase();
    const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/login` } });
    if (error) throw error;
    return { needsConfirmation: !data.session, email };
  },
  async signIn({ email, password }) {
    const sb = await getSupabase();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return norm(data.session);
  },
  async refreshSession() { const sb = await getSupabase(); const { data, error } = await sb.auth.refreshSession(); if (error) throw error; return norm(data.session); },
  async signOut() { const sb = await getSupabase(); await sb.auth.signOut(); },
  async resetPassword(email) {
    const sb = await getSupabase();
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) throw error;
    return true;
  },
  async updatePassword(password) { const sb = await getSupabase(); const { error } = await sb.auth.updateUser({ password }); if (error) throw error; return true; },
  async resendConfirmation(email) { const sb = await getSupabase(); const { error } = await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${window.location.origin}/login` } }); if (error) throw error; return true; },
  async confirmMockEmail() { return true; },
};

const provider = USE_SUPABASE ? real : mock;
export const authProvider = USE_SUPABASE ? 'supabase' : 'mock';
export const getSession = () => provider.getSession();
export const getAccessToken = async () => (await provider.getSession())?.access_token ?? null;
export const refreshAccessToken = async () => (await provider.refreshSession())?.access_token ?? null;
export const signUp = (p) => provider.signUp(p);
export const signIn = (p) => provider.signIn(p);
export const signOut = () => provider.signOut();
export const resetPassword = (e) => provider.resetPassword(e);
export const updatePassword = (p) => provider.updatePassword(p);
export const resendConfirmation = (e) => provider.resendConfirmation(e);
export const confirmMockEmail = (e) => provider.confirmMockEmail(e);

/** Subscribe to auth changes. Returns an unsubscribe fn. */
export function onAuthChange(cb) {
  if (!USE_SUPABASE) { listeners.add(cb); return () => listeners.delete(cb); }
  let unsub = () => {};
  let cancelled = false;
  getSupabase().then((sb) => {
    if (cancelled) return;
    const { data } = sb.auth.onAuthStateChange((event, session) => cb(norm(session), event));
    unsub = () => data.subscription.unsubscribe();
  });
  return () => { cancelled = true; unsub(); };
}
