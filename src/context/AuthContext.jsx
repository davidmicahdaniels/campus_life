import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as auth from '../services/supabase/auth';
import { studentApi, onUnauthorized, onAccountInactive, ApiError } from '../services/api';

/** Backend: a brand-new user gets 403 "Profile not found. Please complete your profile first." (not 404). */
const isNoProfile = (e) => e instanceof ApiError && (e.status === 404 || (e.status === 403 && /profile not found|complete your profile/i.test(e.message)));

/**
 * status: 'loading' | 'anon' | 'needs_profile' | 'blocked' | 'ready'
 * `user` is the application profile (+ roles, verification_status) loaded from Express — never from the browser token.
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [blockedMessage, setBlockedMessage] = useState('');
  const loadingFor = useRef(null);

  const loadProfile = useCallback(async (sess) => {
    if (!sess) { setUser(null); setStatus('anon'); return; }
    loadingFor.current = sess.user.id;
    try {
      const { data } = await studentApi.me();
      if (loadingFor.current !== sess.user.id) return;
      setUser(data); setStatus('ready');
    } catch (e) {
      if (isNoProfile(e)) { setUser(null); setStatus('needs_profile'); }
      else if (e instanceof ApiError && e.status === 403) { setUser(null); setBlockedMessage(e.message); setStatus('blocked'); }
      else if (e instanceof ApiError && e.status === 401) { await auth.signOut(); }
      else { setUser(null); setBlockedMessage(e.message || 'Could not reach the server.'); setStatus('blocked'); }
    }
  }, []);

  useEffect(() => {
    let alive = true;
    auth.getSession().then((s) => { if (!alive) return; setSession(s); loadProfile(s); });
    const off = auth.onAuthChange((s) => { setSession(s); loadProfile(s); });
    onUnauthorized(() => { auth.signOut(); });
    onAccountInactive((msg) => { setUser(null); setBlockedMessage(msg || 'Your account is not active.'); setStatus('blocked'); });
    return () => { alive = false; off(); };
  }, [loadProfile]);

  const refreshProfile = useCallback(async () => { const { data } = await studentApi.me(); setUser(data); return data; }, []);
  const createProfile = useCallback(async (body) => { const { data } = await studentApi.createProfile(body); setUser(data); setStatus('ready'); return data; }, []);
  const updateProfile = useCallback(async (body) => { const { data } = await studentApi.updateMe(body); setUser(data); return data; }, []);

  const value = useMemo(() => ({
    session, user, status, blockedMessage,
    isAuthenticated: !!session, isAdmin: !!user?.roles?.includes('admin'),
    hasRole: (...r) => r.some((x) => user?.roles?.includes(x)),
    isVerified: user?.verification_status === 'approved',
    signIn: auth.signIn, signUp: auth.signUp, signOut: auth.signOut, refreshProfile, createProfile, updateProfile, reload: () => loadProfile(session),
  }), [session, user, status, blockedMessage, refreshProfile, createProfile, updateProfile, loadProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
