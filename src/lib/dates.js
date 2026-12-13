// Pure date helpers + local sunrise/sunset maths. No DOM / React, so it is also used at build time.
export const DAYMS = 86400000;

export function validISO(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = new Date(s + 'T12:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === s;
}

export function isoDay(start, offset) {
  const d = new Date(start + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

/** Today's calendar date (YYYY-MM-DD) in a given IANA time zone. */
export function todayIn(timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const v = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${v.year}-${v.month}-${v.day}`;
}

const fmt = opts => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...opts });
const at = iso => new Date(iso + 'T12:00:00Z');
export const longDate = iso => fmt({ month: 'long', day: 'numeric', year: 'numeric' }).format(at(iso));
export const shortDate = iso => fmt({ month: 'short', day: 'numeric' }).format(at(iso));
export const shortDateYear = iso => fmt({ month: 'short', day: 'numeric', year: 'numeric' }).format(at(iso));
export const weekday = iso => fmt({ weekday: 'long' }).format(at(iso));
export const monthName = iso => fmt({ month: 'long' }).format(at(iso));
export const dateRange = (a, b) => shortDate(a) + ' – ' + longDate(b);
export const daysBetween = (a, b) => Math.round((at(b) - at(a)) / DAYMS);

// SunCalc-style compact solar formula (astronomical approximation), computed locally.
const RAD = Math.PI / 180, J1970 = 2440588, J2000 = 2451545;
const julian = date => date.valueOf() / DAYMS - .5 + J1970;
const fromJulian = j => new Date((j + .5 - J1970) * DAYMS);

export function sunTimes(iso, latitude, longitude) {
  const date = new Date(iso + 'T20:00:00Z'), lw = -longitude * RAD, phi = latitude * RAD, d = julian(date) - J2000;
  const n = Math.round(d - .0009 - lw / (2 * Math.PI));
  const ds = .0009 + lw / (2 * Math.PI) + n;
  const M = (357.5291 + .98560028 * ds) * RAD;
  const C = (1.9148 * Math.sin(M) + .0200 * Math.sin(2 * M) + .0003 * Math.sin(3 * M)) * RAD;
  const L = M + C + 102.9372 * RAD + Math.PI;
  const dec = Math.asin(Math.sin(L) * Math.sin(23.4397 * RAD));
  const Jnoon = J2000 + ds + .0053 * Math.sin(M) - .0069 * Math.sin(2 * L);
  const cosH = (Math.sin(-.833 * RAD) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
  if (cosH < -1 || cosH > 1) return null;
  const h = Math.acos(cosH), a = .0009 + (h + lw) / (2 * Math.PI) + n;
  const jSet = J2000 + a + .0053 * Math.sin(M) - .0069 * Math.sin(2 * L);
  return { sunrise: fromJulian(Jnoon - (jSet - Jnoon)), sunset: fromJulian(jSet) };
}

export const localClock = (date, timeZone) =>
  new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true }).format(date);
