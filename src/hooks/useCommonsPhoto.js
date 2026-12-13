import { useEffect, useState } from 'react';
import { fetchCommonsPhoto } from '../lib/commons.js';

/**
 * Resolve a Wikimedia Commons photo for `query` once `enabled` is true.
 * Falls back to `fallback` ({src, credit}) when nothing is found.
 * Returns { status: 'idle'|'loading'|'ready'|'fallback'|'none', src, href, credit }.
 */
export function useCommonsPhoto(query, enabled, fallback) {
  const [photo, setPhoto] = useState({ status: 'idle' });
  useEffect(() => {
    if (!enabled || !query) return;
    let alive = true;
    setPhoto({ status: 'loading' });
    fetchCommonsPhoto(query).then(
      p => alive && setPhoto({ status: 'ready', ...p }),
      () => alive && setPhoto(fallback?.src ? { status: 'fallback', src: fallback.src, credit: fallback.credit } : { status: 'none' }),
    );
    return () => { alive = false; };
  }, [query, enabled, fallback?.src, fallback?.credit]);
  return photo;
}
