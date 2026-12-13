import { BASE_URL } from '../config/env.js';

// Every runtime URL to a file in /public goes through here so the app works under any GitHub Pages base path.
export const assetUrl = path => BASE_URL + String(path).replace(/^\/+/, '');

export const tripYamlUrl = id => assetUrl(`trips/${encodeURIComponent(id)}.yaml`);
export const tripIndexUrl = () => assetUrl('trips/index.json');

/** Google Maps driving link from `{origin, destination, waypoints}` or a raw `{url}`. */
export function directionsUrl(dir = {}) {
  if (dir.url) return dir.url;
  const p = new URLSearchParams({ api: '1', origin: dir.origin || '', destination: dir.destination || '', travelmode: 'driving' });
  if (dir.waypoints?.length) p.set('waypoints', dir.waypoints.join('|'));
  return 'https://www.google.com/maps/dir/?' + p;
}
