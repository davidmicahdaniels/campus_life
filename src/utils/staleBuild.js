/**
 * After a new version is deployed, a page that was already open still asks for page files that no longer exist.
 * The browser then fails to load them and the screen goes blank. Reloading once fetches the new version.
 */
const KEY = 'cl_stale_reload';
export const isStaleBuildError = (e) => /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS/i.test(String(e?.message || e || ''));

/** Reloads the page once; a second failure within 20 seconds is left alone so a real outage cannot loop. */
export function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 20000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch { /* no storage: reload anyway, once */ }
  window.location.reload();
  return true;
}

export function installStaleBuildRecovery() {
  window.addEventListener('vite:preloadError', (e) => { e.preventDefault?.(); reloadOnce(); });
  window.addEventListener('unhandledrejection', (e) => { if (isStaleBuildError(e.reason)) { e.preventDefault?.(); reloadOnce(); } });
}
