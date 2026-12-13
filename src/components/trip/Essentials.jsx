import { SectionHead } from '../common/SectionHead.jsx';
import { ExternalLink } from '../common/ExternalLink.jsx';
import { Inline } from '../common/Inline.jsx';
import { usePersistentState } from '../../hooks/usePersistentState.js';

const isIndexList = v => Array.isArray(v) && v.every(Number.isInteger);

function Checklist({ trip, days }) {
  const [done, setDone] = usePersistentState(`trip:${trip.id}:checklist`, [], { legacyKey: trip.legacyStorage?.checklist, validate: isIndexList });
  const text = t => (t.day ? t.text.replace('{date}', days[t.day - 1].dateLabel) : t.text);
  const toggle = (i, on) => setDone(prev => (on ? [...new Set([...prev, i])] : prev.filter(n => n !== i)));
  return (
    <div className="prep-panel">
      <h3>Trip checklist <span className="check-count">· {done.length}/{trip.checklist.length} done</span></h3>
      <div className="checklist">
        {trip.checklist.map((t, i) => {
          const checked = done.includes(i);
          return (
            <label key={i} className={'check-item' + (checked ? ' checked' : '')}>
              <input type="checkbox" checked={checked} onChange={e => toggle(i, e.target.checked)} />
              <span>{text(t)}</span>
            </label>
          );
        })}
      </div>
      <p className="fine">Selections are saved in your browser on this device.</p>
    </div>
  );
}

export function Essentials({ trip, days, section }) {
  return (
    <section id="essentials" className="prep">
      <div className="wrap">
        <SectionHead {...section} eyebrowStyle={{ color: '#e9c39e' }} />
        <div className="prep-grid">
          {trip.checklist.length > 0 && <Checklist trip={trip} days={days} />}
          <div className="prep-panel sources">
            <h3>Official links &amp; notes</h3>
            {trip.links.map((l, i) => <ExternalLink key={`${i}-${l.url}`} href={l.url}>{l.label} ↗</ExternalLink>)}
            {trip.notes.map((n, i) => <p key={i}><Inline text={n} /></p>)}
            <p style={{ marginTop: 17 }}><strong>Weather:</strong> Daily forecasts (when within the forecast window) and historical 2019–2025 date-window averages use <ExternalLink style={{ display: 'inline' }} href="https://open-meteo.com/">Open-Meteo ↗</ExternalLink>. Historical wet-day frequency is <em>not</em> a prediction. Model output represents the named location, not necessarily a mountain trailhead. Unavailable data are explicitly labeled; offline fallback estimates are only for the originally planned month.</p>
            <p><strong>Daylight:</strong> Sunrise and sunset are calculated in the browser for each selected date and featured destination in its local time zone, including daylight saving changes. Allow a few minutes of astronomical approximation and do not equate sunset with park closing time.</p>
            <p><strong>Images:</strong> Day images are sourced at page load from Wikimedia Commons where available, with photographer/source links. Photos are illustrative; exact attractions may differ.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
