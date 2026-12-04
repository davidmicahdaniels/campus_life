import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/** List filters + page kept in the URL so filtered views are shareable and survive back-navigation. */
export function useListParams(defaults = {}, prefix = '') {
  const [sp, setSp] = useSearchParams();
  const params = useMemo(() => {
    const out = { ...defaults };
    sp.forEach((v, k) => { if (!prefix || k.startsWith(prefix)) out[prefix ? k.slice(prefix.length) : k] = v; });
    return out;
    // eslint-disable-next-line
  }, [sp, prefix]);
  const setParams = useCallback((patch, { resetPage = true } = {}) => {
    setSp((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(patch).forEach(([k, v]) => { const key = prefix + k; if (v === '' || v == null || v === defaults[k]) next.delete(key); else next.set(key, v); });
      if (resetPage && !('page' in patch)) next.delete(`${prefix}page`);
      return next;
    }, { replace: true });
  }, [setSp, prefix]); // eslint-disable-line
  const clear = useCallback((keys) => setParams(Object.fromEntries(keys.map((k) => [k, '']))), [setParams]);
  return [params, setParams, clear];
}
