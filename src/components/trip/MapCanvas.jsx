// MapLibre wrapper (lazy-loaded chunk). The line is a geographic overview, not road geometry.
import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl'; // v6 is ESM-only with named exports
import 'maplibre-gl/dist/maplibre-gl.css';
// MapLibre v6 locates its worker relative to its own file, which bundling breaks.
// The `?url` query makes webpack emit the (self-contained) worker file as-is and return its URL
// (rule in webpack.config.js); MapLibre starts it as a module worker.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

maplibregl.setWorkerUrl(workerUrl);

const DEFAULT_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export default function MapCanvas({ trip, names, isAll, fallback: Fallback }) {
  const host = useRef(null);
  const map = useRef(null);
  const markers = useRef([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(null);
  const { places } = trip;
  const lngLat = name => { const c = places[name]?.coords; return c ? [c[1], c[0]] : null; };
  const line = list => ({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: list.map(lngLat).filter(Boolean) } }] });

  // Create the map once per trip.
  useEffect(() => {
    let m;
    try {
      m = new maplibregl.Map({
        container: host.current,
        style: trip.map.style || DEFAULT_STYLE,
        center: trip.map.center || [-112, 35],
        zoom: trip.map.zoom ?? 4,
        dragRotate: false,
        pitchWithRotate: false,
      });
    } catch (e) {
      console.warn('Map init failed', e);
      setFailed('The map could not initialize in this browser.');
      return;
    }
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    m.on('load', () => {
      m.addSource('trip-line', { type: 'geojson', data: line(trip.route) });
      m.addLayer({ id: 'trip-halo', type: 'line', source: 'trip-line', paint: { 'line-color': '#ffffff', 'line-width': 8, 'line-opacity': .9 } });
      m.addLayer({ id: 'trip-dashed', type: 'line', source: 'trip-line', paint: { 'line-color': '#244a4a', 'line-width': 4, 'line-dasharray': [2, 1.5], 'line-opacity': .95 } });
      setReady(true);
    });
    m.on('error', e => console.warn('Map style or tile request failed:', e?.error || e));
    return () => {
      markers.current.forEach(mk => mk.remove());
      markers.current = [];
      m.remove();
      map.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip]);

  // Redraw line, markers and bounds for the selected leg.
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    m.getSource('trip-line')?.setData(line(names));
    markers.current.forEach(mk => mk.remove());
    const shown = isAll ? Object.keys(places).filter(n => places[n].kind !== 'via') : [...new Set(names)];
    const ends = isAll ? [] : [names[0], names[names.length - 1]];
    markers.current = shown.filter(n => places[n]).map(name => {
      const overnight = places[name].kind === 'overnight';
      const el = document.createElement('div');
      el.className = 'map-pin' + (overnight ? '' : ' over') + (ends.includes(name) ? ' selected' : '');
      el.setAttribute('aria-label', name);
      const popup = new maplibregl.Popup({ offset: 16 }).setText(`${name} · ${overnight ? 'Overnight / primary stop' : 'Sightseeing / rest stop'}`);
      return new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(lngLat(name)).setPopup(popup).addTo(m);
    });
    const bounds = new maplibregl.LngLatBounds();
    names.map(lngLat).filter(Boolean).forEach(p => bounds.extend(p));
    if (!bounds.isEmpty()) m.fitBounds(bounds, { padding: 38, maxZoom: 9, duration: 350 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, names, isAll]);

  if (failed) return <Fallback>{failed}</Fallback>;
  return <div ref={host} className="map-canvas" />;
}
