// Runtime data access. Results are memoised per session; the service worker adds offline caching on top.
import { parseTripYaml, TripError, TRIP_ID_RE } from './tripSchema.js';
import { tripYamlUrl, tripIndexUrl } from './paths.js';
import { isoDay, shortDate, longDate, weekday } from './dates.js';

const memo = new Map();
function once(key, fn) {
  if (!memo.has(key)) {
    const p = fn();
    memo.set(key, p);
    p.catch(() => memo.delete(key)); // allow retry after a failure
  }
  return memo.get(key);
}

async function get(url, notFound) {
  let res;
  try { res = await fetch(url, { cache: 'no-cache' }); }
  catch {
    throw navigator.onLine === false
      ? new TripError('You are offline', 'This page has not been saved on this device yet. Open it once while online to make it available offline.')
      : new TripError('Could not load data', 'The request failed. Check your connection and try again.');
  }
  // A missing static file may come back as the SPA's HTML page (dev server / 404.html fallback).
  const isHtml = (res.headers.get('content-type') || '').includes('text/html');
  if (res.status === 404 || (res.ok && isHtml)) throw notFound;
  if (!res.ok) throw new TripError('Could not load data', `Server responded with HTTP ${res.status}.`);
  return res;
}

export function fetchTrip(id) {
  return once('trip:' + id, async () => {
    if (!TRIP_ID_RE.test(id || '')) throw new TripError('Invalid trip id', `"${id}" is not a valid trip id. Use letters, numbers, "-" or "_".`);
    const res = await get(tripYamlUrl(id), new TripError('Trip not found', `There is no trip called "${id}".`));
    return parseTripYaml(await res.text(), id);
  });
}

export function fetchTripIndex() {
  return once('index', async () => {
    const res = await get(tripIndexUrl(), new TripError('Trip list not found', 'trips/index.json is missing from this build.'));
    const json = await res.json();
    return Array.isArray(json?.trips) ? json.trips : [];
  });
}

/** Attach calendar fields for a chosen start date. Returns new day objects (trip data is never mutated). */
export function datedDays(trip, start) {
  return trip.days.map((d, i) => {
    const date = isoDay(start, i);
    return { ...d, index: i, date, anchor: 'day-' + date, dateLabel: shortDate(date), dateFull: longDate(date), dow: weekday(date) };
  });
}
