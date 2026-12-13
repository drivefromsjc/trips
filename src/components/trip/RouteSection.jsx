import { lazy, Suspense, useState } from 'react';
import { SectionHead } from '../common/SectionHead.jsx';
import { ErrorBoundary } from '../common/ErrorBoundary.jsx';
import { ExternalLink } from '../common/ExternalLink.jsx';
import { directionsUrl } from '../../lib/paths.js';

// MapLibre is large; load it only on trip pages, after first paint.
const MapCanvas = lazy(() => import(/* webpackChunkName: "map" */ './MapCanvas.jsx'));

const MapMessage = ({ children }) => (
  <div className="map-error"><strong>Map temporarily unavailable.</strong><p>{children}</p><p>Use the Google Maps directions button to view the route and stops.</p></div>
);

export function RouteSection({ trip, section }) {
  const [selected, setSelected] = useState('all');
  const isAll = selected === 'all';
  const day = isAll ? null : trip.days[+selected];
  const names = isAll ? trip.route : day.route;

  return (
    <section id="route" className="section">
      <div className="wrap">
        <SectionHead {...section} />
        <div className="map-layout">
          <div className="map-box" role="application" aria-label="Interactive overview map of the trip route and stops">
            <ErrorBoundary fallback={<MapMessage>The map could not load. Check your internet connection.</MapMessage>}>
              <Suspense fallback={<div className="map-placeholder">Loading map…</div>}>
                <MapCanvas trip={trip} names={names} isAll={isAll} fallback={MapMessage} />
              </Suspense>
            </ErrorBoundary>
          </div>
          <aside className="map-aside">
            <h3>Follow the route</h3>
            <p>Choose a day to focus the map on that leg, or show the complete trip.</p>
            <label className="meta-label" htmlFor="mapSelect">Explore a day</label>
            <select id="mapSelect" value={selected} onChange={e => setSelected(e.target.value)}>
              <option value="all">Entire {trip.days.length}-day route</option>
              {trip.days.map((d, i) => <option key={i} value={i}>Day {i + 1} · {d.from} → {d.to}</option>)}
            </select>
            <div className="maplegend">
              <div><span className="dot blue" />Route overview line</div>
              <div><span className="dot" />Overnight destination</div>
              <div><span className="dot green" />Sightseeing / break stop</div>
            </div>
            <p className="route-note"><strong>Map note:</strong> Connecting lines are a geographic overview, <em>not</em> turn-by-turn road geometry. Use the daily driving-directions links for navigable roads. Actual travel times depend on traffic, weather and closures.</p>
            <ExternalLink className="cta" href={directionsUrl(isAll ? trip.map.overview : day.directions)}>
              {isAll ? 'Open trip overview in Google Maps ↗' : `Open day ${+selected + 1} driving directions ↗`}
            </ExternalLink>
          </aside>
        </div>
      </div>
    </section>
  );
}
