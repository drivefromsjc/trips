// Interactive overview map (MapLibre + OpenFreeMap). The connecting line is a geographic overview, not road geometry.
import { $, esc } from './util.js';
import { directionsUrl } from './render.js';

export function createTripMap(trip) {
  const host = $('#map'), select = $('#mapSelect'), link = $('#selectedDirections');
  const { places, days } = trip;
  const ll = name => { const p = places[name]?.coords; return p ? [p[1], p[0]] : null; };
  const geoLine = names => ({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: names.map(ll).filter(Boolean) }, properties: {} }] });
  const fail = msg => { host.innerHTML = '<div class="map-error"><strong>Map temporarily unavailable.</strong><p>' + esc(msg) + '</p><p>Use the Google Maps directions button to view the route and stops.</p></div>'; };

  let map = null, ready = false, active = 'all', markers = [];
  const overviewNames = Object.keys(places).filter(n => places[n].kind !== 'via');

  function marker(name, active) {
    const overnight = places[name].kind === 'overnight';
    const el = document.createElement('div');
    el.className = 'map-pin ' + (overnight ? '' : 'over') + (active ? ' selected' : '');
    el.setAttribute('aria-label', name);
    const popup = new maplibregl.Popup({ offset: 16 }).setText(name + ' · ' + (overnight ? 'Overnight / primary stop' : 'Sightseeing / rest stop'));
    return new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(ll(name)).setPopup(popup).addTo(map);
  }

  function draw(v) {
    active = v;
    const names = v === 'all' ? trip.route : days[+v].route;
    link.href = v === 'all' ? directionsUrl(trip.map.overview || {}) : directionsUrl(days[+v].directions);
    link.textContent = v === 'all' ? 'Open trip overview in Google Maps ↗' : 'Open day ' + (+v + 1) + ' driving directions ↗';
    if (!ready) return;
    map.getSource('trip-line').setData(geoLine(names));
    markers.forEach(m => m.remove()); markers = [];
    const shown = v === 'all' ? overviewNames : [...new Set(names)];
    shown.forEach(n => { if (!places[n]) return; markers.push(marker(n, v !== 'all' && (n === names[0] || n === names[names.length - 1]))); });
    const b = new maplibregl.LngLatBounds(); names.map(ll).filter(Boolean).forEach(p => b.extend(p));
    if (!b.isEmpty()) map.fitBounds(b, { padding: 38, maxZoom: 9, duration: 350 });
  }

  if (typeof maplibregl === 'undefined') fail('The map library could not load. Check your internet connection.');
  else {
    try {
      map = new maplibregl.Map({ container: 'map', style: trip.map.style || 'https://tiles.openfreemap.org/styles/liberty', center: trip.map.center || [-112, 35], zoom: trip.map.zoom ?? 4, attributionControl: true, dragRotate: false, pitchWithRotate: false });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.on('load', () => {
        map.addSource('trip-line', { type: 'geojson', data: geoLine(trip.route) });
        map.addLayer({ id: 'trip-halo', type: 'line', source: 'trip-line', paint: { 'line-color': '#ffffff', 'line-width': 8, 'line-opacity': .9 } });
        map.addLayer({ id: 'trip-dashed', type: 'line', source: 'trip-line', paint: { 'line-color': '#244a4a', 'line-width': 4, 'line-dasharray': [2, 1.5], 'line-opacity': .95 } });
        ready = true; draw(active);
      });
      map.on('error', e => console.warn('Map style or tile request failed:', e?.error || e));
    } catch { fail('The map could not initialize in this browser.'); }
  }
  draw('all');
  select.addEventListener('change', e => draw(e.target.value));
}
