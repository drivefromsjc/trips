import { useCallback, useEffect, useRef, useState } from 'react';
import { Workbox } from 'workbox-window';
import { BASE_URL, IS_PRODUCTION } from '../config/env.js';

const HOUR = 60 * 60 * 1000;

/**
 * Registers the Workbox-generated service worker (production only) and tracks its lifecycle.
 * Returns { offlineReady, needRefresh, update, dismiss }.
 *  - offlineReady: the app shell has been cached for the first time.
 *  - needRefresh:  a new version is installed and waiting; call update() to activate it and reload.
 */
export function useServiceWorker() {
  const [offlineReady, setOfflineReady] = useState(false);
  const [needRefresh, setNeedRefresh] = useState(false);
  const wb = useRef(null);

  useEffect(() => {
    if (!IS_PRODUCTION || !('serviceWorker' in navigator)) return;
    const workbox = new Workbox(`${BASE_URL}sw.js`, { scope: BASE_URL });
    wb.current = workbox;

    workbox.addEventListener('installed', e => { if (!e.isUpdate) setOfflineReady(true); });
    workbox.addEventListener('waiting', () => setNeedRefresh(true));

    let timer;
    workbox.register().then(reg => {
      // Long-lived installed PWAs should still notice new deployments.
      if (reg) timer = setInterval(() => reg.update(), HOUR);
    }).catch(e => console.warn('Service worker registration failed', e));
    return () => clearInterval(timer);
  }, []);

  const update = useCallback(() => {
    const workbox = wb.current;
    if (!workbox) return;
    // Reload once the new worker has taken control, so the page and its cached assets are the same version.
    workbox.addEventListener('controlling', () => window.location.reload());
    workbox.messageSkipWaiting();
  }, []);

  const dismiss = useCallback(() => { setNeedRefresh(false); setOfflineReady(false); }, []);

  return { offlineReady, needRefresh, update, dismiss };
}
