import { useEffect, useRef, useState } from 'react';
import { clearWeatherCaches, fallbackWeather, loadDayWeather, weatherMode } from '../lib/weather.js';

const CONCURRENCY = 3;

/**
 * Loads weather for every day with a small worker pool.
 * Re-runs when dates/locations change; `refreshNonce` changes force a cache-bypassing refresh.
 * Returns { entries: { [dayIndex]: { phase: 'loading'|'ready'|'failed', mode, data } }, message }.
 */
export function useTripWeather(days, refreshNonce) {
  const [state, setState] = useState({ entries: {}, message: 'Loading date-specific information…' });
  const lastNonce = useRef(refreshNonce);
  const key = days.map(d => `${d.date}@${d.weather.coords.join(',')}`).join('|');

  useEffect(() => {
    let cancelled = false;
    const force = lastNonce.current !== refreshNonce;
    lastNonce.current = refreshNonce;
    if (force) clearWeatherCaches(days);

    const modes = days.map(d => weatherMode(d.date));
    const entries = Object.fromEntries(days.map((d, i) => [i, { phase: 'loading', mode: modes[i], data: fallbackWeather(d, 'loading') }]));
    setState({ entries, message: 'Updating daylight and weather…' });

    const patch = (i, entry) => !cancelled && setState(s => ({ ...s, entries: { ...s.entries, [i]: entry } }));
    const say = message => !cancelled && setState(s => ({ ...s, message }));
    let cursor = 0, done = 0, failed = 0;

    const worker = async () => {
      while (!cancelled && cursor < days.length) {
        const i = cursor++, day = days[i];
        try {
          patch(i, { phase: 'ready', mode: modes[i], data: await loadDayWeather(day, modes[i]) });
        } catch (e) {
          console.warn('Weather error:', day.date, e);
          failed++;
          patch(i, { phase: 'failed', mode: modes[i], data: fallbackWeather(day, 'failed') });
        }
        done++;
        say(`Weather updated ${done}/${days.length} days${failed ? ` · ${failed} using fallback` : ''}`);
      }
    };
    Promise.all(Array.from({ length: CONCURRENCY }, worker)).then(() => say(failed
      ? `Updated ${done} days · ${failed} weather lookups unavailable; see labels below`
      : `Updated all ${done} days · forecasts refresh on reload (up to 2-hour in-memory cache)`));

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures the relevant parts of `days`
  }, [key, refreshNonce]);

  return state;
}
