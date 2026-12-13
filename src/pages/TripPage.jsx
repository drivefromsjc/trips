import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell.jsx';
import { StatusCard } from '../components/common/StatusCard.jsx';
import { SectionHead } from '../components/common/SectionHead.jsx';
import { TripHero } from '../components/trip/TripHero.jsx';
import { TripStats } from '../components/trip/TripStats.jsx';
import { DateControl } from '../components/trip/DateControl.jsx';
import { RouteSection } from '../components/trip/RouteSection.jsx';
import { DayNav } from '../components/trip/DayNav.jsx';
import { DayCard } from '../components/trip/DayCard.jsx';
import { Essentials } from '../components/trip/Essentials.jsx';
import { useResource } from '../hooks/useResource.js';
import { usePersistentState, RAW_CODEC } from '../hooks/usePersistentState.js';
import { useTripWeather } from '../hooks/useTripWeather.js';
import { useActiveSection, useDocumentMeta, useScrollToHashOnce } from '../hooks/dom.js';
import { fetchTrip, datedDays } from '../lib/tripApi.js';
import { dateRange, validISO } from '../lib/dates.js';
import { SITE } from '../config/site.js';

// Default section copy; each trip can override any field under `sections:` in its YAML.
const SECTION_DEFAULTS = {
  route: { eyebrow: '01 / The big picture', title: 'The route at a glance.', intro: 'Follow the journey on the map. Tap the markers to explore each stop.' },
  itinerary: { eyebrow: '02 / Daily journal', title: 'Every day has a story.', intro: 'Timed stops, places to see, date-specific sunrise and sunset, live forecasts when available, historical climate when not, and practical notes.' },
  essentials: { eyebrow: '03 / Before you go', title: 'A little planning goes a long way.', intro: 'Save the bookings, check conditions, and keep enough flexibility for the roads between the highlights.' },
};

/** Route: /trips/:tripId — loads the YAML, then hands a validated trip to <TripView>. */
export default function TripPage() {
  const { tripId } = useParams();
  const { status, data: trip, error } = useResource(() => fetchTrip(tripId), tripId);

  if (status === 'ready') return <TripView key={trip.id} trip={trip} />;
  return (
    <PageShell nav={null} footer={SITE.name}>
      {status === 'loading' ? <StatusCard loading title="Loading trip…" /> : <StatusCard error={error} />}
    </PageShell>
  );
}

function TripView({ trip }) {
  const [start, setStart] = usePersistentState(`trip:${trip.id}:start`, trip.startDate, {
    legacyKey: trip.legacyStorage?.start, validate: validISO, codec: RAW_CODEC,
  });
  const [refreshNonce, setRefreshNonce] = useState(0);

  const days = useMemo(() => datedDays(trip, start), [trip, start]);
  const weather = useTripWeather(days, refreshNonce);
  const activeDay = useActiveSection(days.map(d => d.anchor));
  const sections = useMemo(() => Object.fromEntries(Object.entries(SECTION_DEFAULTS).map(([k, v]) => [k, { ...v, ...trip.sections[k] }])), [trip]);
  const photoFallback = useMemo(() => {
    const src = trip.photos?.fallback || trip.hero.image?.url;
    return src ? { src, credit: trip.photos?.fallbackCredit || 'Illustrative landscape' } : null;
  }, [trip]);

  const range = dateRange(days[0].date, days[days.length - 1].date);
  useDocumentMeta({ title: trip.title, description: trip.description || trip.title, themeColor: trip.themeColor || SITE.themeColor });
  useScrollToHashOnce(true);

  return (
    <PageShell
      nav={<>
        <a href="#route">The route</a>
        <a href="#itinerary">Day by day</a>
        <a href="#essentials">Trip essentials</a>
        <button type="button" className="printbtn" onClick={() => window.print()}>Print guide ↗</button>
      </>}
      footer={<>{trip.footer || 'Made for the journey'} · {trip.brand?.name || trip.title} · {range} · <a href="#top">Back to top ↑</a></>}
    >
      <TripHero trip={trip} range={range} />
      <TripStats trip={trip} />
      <DateControl
        start={start}
        plannedStart={trip.startDate}
        plannedRange={dateRange(trip.startDate, trip.endDate)}
        message={weather.message}
        onChange={setStart}
        onReset={() => setStart(trip.startDate)}
        onRefresh={() => setRefreshNonce(n => n + 1)}
      />
      <RouteSection trip={trip} section={sections.route} />
      <section id="itinerary" className="section" style={{ paddingTop: 24 }}>
        <div className="wrap">
          <SectionHead {...sections.itinerary} />
          <div className="day-layout">
            <DayNav days={days} activeId={activeDay} />
            <div>{days.map(d => <DayCard key={d.index} day={d} weather={weather.entries[d.index]} photoFallback={photoFallback} />)}</div>
          </div>
        </div>
      </section>
      <Essentials trip={trip} days={days} section={sections.essentials} />
    </PageShell>
  );
}
