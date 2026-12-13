import { Link } from 'react-router-dom';

/** Full-width loading / error / not-found card. Pass `error` (TripError or Error) to render problems. */
export function StatusCard({ title, detail, error, loading = false, action = true }) {
  if (loading) {
    return <div className="loading-card" role="status" aria-live="polite"><span className="spinner" aria-hidden="true" />{title || 'Loading…'}</div>;
  }
  const heading = title || error?.title || 'Something went wrong';
  const text = detail ?? error?.detail ?? (error && !error.title ? error.message : '');
  const problems = error?.problems || [];
  return (
    <div className="status-card" role="alert">
      <div className="eyebrow">Trip guide</div>
      <h1 className="serif">{heading}</h1>
      {text && <p>{text}</p>}
      {problems.length > 0 && <ul>{problems.map(p => <li key={p}>{p}</li>)}</ul>}
      {action && <p><Link className="pillbtn" to="/">See all trips</Link></p>}
    </div>
  );
}
