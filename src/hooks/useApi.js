import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Data-fetching hook around the shared API layer.
 *   const { data, meta, loading, error, reload } = useApi(() => marketplaceApi.list(params), [params])
 * `fetcher` must return the standard envelope ({ data, meta }).
 */
export function useApi(fetcher, deps = [], { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, meta: null, loading: enabled, error: null });
  const seq = useRef(0);
  const fetchRef = useRef(fetcher);
  fetchRef.current = fetcher;

  const run = useCallback(async ({ silent = false } = {}) => {
    const id = ++seq.current;
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const r = await fetchRef.current();
      if (id === seq.current) setState({ data: r.data, meta: r.meta, loading: false, error: null });
    } catch (e) {
      if (id === seq.current) setState((s) => ({ ...s, loading: false, error: e }));
    }
  }, []);

  useEffect(() => { if (enabled) run(); else setState((s) => ({ ...s, loading: false })); /* eslint-disable-next-line */ }, [enabled, ...deps]);
  const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })), []);
  return { ...state, reload: run, setData };
}

export function useDebounce(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

/** Wraps an async action with loading state and toast feedback. */
export function useAction(toast) {
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (fn, { success, error = true } = {}) => {
    setBusy(true);
    try {
      const r = await fn();
      if (success) toast.success(typeof success === 'string' ? success : r?.message || 'Done');
      return r;
    } catch (e) {
      if (error) toast.error(e.message || 'Something went wrong');
      throw e;
    } finally { setBusy(false); }
  }, [toast]);
  return [run, busy];
}

export function useDocumentTitle(title) {
  useEffect(() => { document.title = title ? `${title} · Campus Life` : 'Campus Life — One Platform. Everything Campus.'; }, [title]);
}

export function useGeolocation() {
  const [pos, setPos] = useState(null);
  const [error, setError] = useState(null);
  const request = useCallback(() => {
    if (!navigator.geolocation) { setError('Location is not supported on this device'); return; }
    navigator.geolocation.getCurrentPosition((p) => { setPos([p.coords.latitude, p.coords.longitude]); setError(null); }, (e) => setError(e.message || 'Could not get your location'), { timeout: 8000 });
  }, []);
  return { pos, error, request };
}
