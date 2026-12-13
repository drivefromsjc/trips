import { useMemo } from 'react';
import { sunTimes, localClock } from '../../lib/dates.js';

const toC = f => Math.round((f - 32) * 5 / 9);
const LOCAL = 'Sunrise/sunset calculated locally';

/** Turns a weather entry into the four display values + status line. */
function describe(entry, label) {
  const w = entry?.data;
  const fetching = `Fetching ${entry?.mode === 'forecast' ? 'forecast' : 'historical climate'} data…`;
  if (!w) {
    return entry?.phase === 'failed'
      ? { temp: 'Unavailable', tempNote: 'Weather service unavailable', precip: '—', precipNote: 'Try refresh', status: `${LOCAL} · Weather could not be loaded` }
      : { temp: '…', tempNote: 'Loading weather…', precip: '…', precipNote: 'Waiting for data', status: fetching };
  }
  const base = { temp: `${Math.round(w.high)}° / ${Math.round(w.low)}°F`, tempNote: `${toC(w.high)}° / ${toC(w.low)}°C · ${label}` };
  const view = w.kind === 'Forecast'
    ? { precip: w.rainChance == null ? 'Not available' : `${Math.round(w.rainChance)}%`, precipNote: w.condition + (w.rainAmount == null ? '' : ` · ${w.rainAmount.toFixed(2)} in predicted precipitation`), status: `Live forecast · ${w.source} · ${LOCAL}` }
    : { precip: w.wetFrequency == null ? '—' : `${w.wetFrequency}%`, precipNote: 'Historical wet-day frequency, NOT a rain forecast', status: `${w.source} · Typical conditions, NOT a forecast · ${LOCAL}` };
  return { ...base, ...view, status: entry.phase === 'loading' ? fetching : view.status };
}

export function DayWeather({ day, entry }) {
  const { coords, tz, label } = day.weather;
  const sun = useMemo(() => sunTimes(day.date, coords[0], coords[1]), [day.date, coords]);
  const v = describe(entry, label);
  return (
    <div className="sunbox">
      <div><span className="weatherlabel">☀ Sunrise</span><strong>{sun ? localClock(sun.sunrise, tz) : 'Unavailable'}</strong><small>{tz} local time</small></div>
      <div><span className="weatherlabel">◐ Sunset</span><strong>{sun ? localClock(sun.sunset, tz) : 'Unavailable'}</strong><small>Local time</small></div>
      <div><span className="weatherlabel">↗ High / low</span><strong>{v.temp}</strong><small>{v.tempNote}</small></div>
      <div><span className="weatherlabel">☂ Rain likelihood / wet-day frequency</span><strong>{v.precip}</strong><small>{v.precipNote}</small></div>
      <p className="sun-status" aria-live="polite">{v.status}</p>
    </div>
  );
}
