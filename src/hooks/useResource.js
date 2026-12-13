import { useEffect, useState } from 'react';

/**
 * Run an async loader whenever `key` changes.
 * Returns { status: 'loading' | 'ready' | 'error', data, error }.
 */
export function useResource(loader, key) {
  const [state, setState] = useState({ key, status: 'loading', data: null, error: null });

  useEffect(() => {
    let alive = true;
    setState({ key, status: 'loading', data: null, error: null });
    loader().then(
      data => alive && setState({ key, status: 'ready', data, error: null }),
      error => alive && setState({ key, status: 'error', data: null, error }),
    );
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` identifies the request
  }, [key]);

  // Avoid flashing stale data for a previous key during the render before the effect runs.
  return state.key === key ? state : { key, status: 'loading', data: null, error: null };
}
