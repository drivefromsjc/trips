import { memo } from 'react';
import { DayPhoto } from './DayPhoto.jsx';
import { DayWeather } from './DayWeather.jsx';
import { StopTimeline, TimelineTable } from './Stops.jsx';
import { ExternalLink } from '../common/ExternalLink.jsx';
import { directionsUrl } from '../../lib/paths.js';

const Meta = ({ label, value }) => <div className="meta"><div className="meta-label">{label}</div><strong>{value}</strong></div>;

export const DayCard = memo(function DayCard({ day, weather, photoFallback }) {
  const n = String(day.index + 1).padStart(2, '0');
  return (
    <article className="day-card" id={day.anchor} aria-labelledby={day.anchor + '-title'}>
      <header className="day-top">
        <div className="day-number">Day {n} &nbsp;·&nbsp; {day.dow}, {day.dateFull}</div>
        <h2 id={day.anchor + '-title'}>{day.title}</h2>
        {day.region && <div className="subregion">{day.region}</div>}
        {day.subtitle && <p className="lede">{day.subtitle}</p>}
      </header>
      <DayPhoto query={day.image} fallback={day.imageFallback ? { src: day.imageFallback, credit: photoFallback?.credit } : photoFallback} />
      <div className="meta-row">
        <Meta label="Start" value={day.from} />
        <Meta label="Overnight" value={day.to} />
        <Meta label="Drive" value={day.drive} />
        <Meta label="Distance" value={day.distance} />
      </div>
      <DayWeather day={day} entry={weather} />
      <div className="day-body">
        <h3 className="body-title">The day, stop by stop</h3>
        <StopTimeline stops={day.stops} />
        {day.tip && <div className="tip"><strong>Travel note:</strong> {day.tip}</div>}
        <div className="summary-head">
          <h3>Timeline summary</h3>
          <ExternalLink className="directions" href={directionsUrl(day.directions)}>Driving directions ↗</ExternalLink>
        </div>
        <TimelineTable stops={day.stops} />
        <div className="overnight">⌂ Overnight · {day.to}</div>
      </div>
    </article>
  );
});
