import { useMemo, useState } from 'react';
import { PageShell } from '../components/layout/PageShell.jsx';
import { SectionHead } from '../components/common/SectionHead.jsx';
import { StatusCard } from '../components/common/StatusCard.jsx';
import { TripCard } from '../components/landing/TripCard.jsx';
import { useResource } from '../hooks/useResource.js';
import { useDocumentMeta } from '../hooks/dom.js';
import { fetchTripIndex } from '../lib/tripApi.js';
import { todayIn } from '../lib/dates.js';
import { SITE } from '../config/site.js';

const FILTERS = { upcoming: 'Upcoming', past: 'Completed', all: 'All' };

export default function LandingPage() {
  useDocumentMeta({ title: `${SITE.name} — Road trip guides`, description: SITE.description, themeColor: SITE.themeColor });
  const { status, data: trips, error } = useResource(fetchTripIndex, 'index');
  const today = useMemo(() => todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone), []);
  const [filter, setFilter] = useState('all');

  const visible = useMemo(() => (trips || []).filter(t =>
    filter === 'all' ? true : filter === 'past' ? t.endDate < today : t.endDate >= today,
  ), [trips, filter, today]);
  const totalDays = (trips || []).reduce((n, t) => n + t.days, 0);

  return (
    <PageShell
      nav={<a href="#trips">All trips</a>}
      footer={<>{SITE.name} · {trips ? `${trips.length} ${trips.length === 1 ? 'trip' : 'trips'}` : 'Road trip guides'} · <a href="#top">Back to top ↑</a></>}
    >
      <section className="hero hero--landing">
        <div className="hero-inner">
          <div className="eyebrow">Road trip guides</div>
          <h1>Drive from<br /><em>San Jose.</em></h1>
          <p>{SITE.description}</p>
          <a href="#trips" className="hero-cta">Browse the trips ↓</a>
        </div>
      </section>
      {trips && (
        <div className="stats" style={{ '--stat-cols': 2 }}>
          <div className="stat"><b>{trips.length}</b><span>Trip guides</span></div>
          <div className="stat"><b>{totalDays}</b><span>Days on the road</span></div>
        </div>
      )}

      <section id="trips" className="section">
        <div className="wrap">
          <div className="landing-head">
            <SectionHead eyebrow="Choose a journey" title="Where to next?" intro="Each guide has an interactive route map, a day-by-day plan, sunrise and sunset, weather and a checklist. Open one once while online and it stays available offline." />
            {trips?.length > 0 && (
              <div className="filter-tabs" role="tablist" aria-label="Filter trips">
                {Object.entries(FILTERS).map(([k, label]) => (
                  <button key={k} role="tab" type="button" aria-selected={filter === k} className={filter === k ? 'active' : ''} onClick={() => setFilter(k)}>{label}</button>
                ))}
              </div>
            )}
          </div>
          {status === 'loading' && <StatusCard loading title="Loading trips…" />}
          {status === 'error' && <StatusCard error={error} action={false} />}
          {status === 'ready' && (visible.length
            ? <div className="trip-grid">{visible.map(t => <TripCard key={t.id} trip={t} today={today} />)}</div>
            : <p className="empty-note">No {FILTERS[filter].toLowerCase()} trips yet.</p>)}
        </div>
      </section>
    </PageShell>
  );
}
