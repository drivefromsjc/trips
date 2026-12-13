import { Link } from 'react-router-dom';
import { dateRange, daysBetween } from '../../lib/dates.js';

/** Where the planned dates sit relative to today. */
function timing(trip, today) {
  if (trip.endDate < today) return { label: 'Completed', tone: 'past' };
  if (trip.startDate <= today) return { label: 'On the road', tone: 'now' };
  const n = daysBetween(today, trip.startDate);
  return { label: n === 1 ? 'Starts tomorrow' : `Starts in ${n} days`, tone: 'soon' };
}

export function TripCard({ trip, today }) {
  const t = timing(trip, today);
  return (
    <article className="trip-card">
      <Link to={`/trips/${trip.id}`} className="trip-card-link" aria-label={`Open ${trip.title}`}>
        <div className="trip-card-media">
          {trip.image
            ? <img src={trip.image} alt={trip.imageAlt} loading="lazy" />
            : <span className="trip-card-icon" aria-hidden="true">{trip.icon || '✳'}</span>}
          <span className={`trip-badge ${t.tone}`}>{t.label}</span>
        </div>
        <div className="trip-card-body">
          <div className="eyebrow">{dateRange(trip.startDate, trip.endDate)} · {trip.days} {trip.days === 1 ? 'day' : 'days'}</div>
          <h3>{trip.title}</h3>
          {trip.summary && <p>{trip.summary}</p>}
          {trip.stats.length > 0 && (
            <ul className="trip-card-stats">
              {trip.stats.map(s => <li key={s.label}><b>{s.value}</b> {s.label}</li>)}
            </ul>
          )}
          {trip.tags.length > 0 && <ul className="trip-tags">{trip.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>}
          <span className="trip-card-cta">Open the guide →</span>
        </div>
      </Link>
    </article>
  );
}
