// Resolve ?trip=<id>, fetch trips/<id>.yaml, parse and validate it.
import { validISO, isoDay } from './dates.js';

export const DEFAULT_TRIP = 'south-west';
const ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;   // blocks path traversal like ?trip=../x

export class TripError extends Error {
  constructor(title, detail, problems = []) { super(title); this.title = title; this.detail = detail; this.problems = problems; }
}

export const getTripId = () => (new URLSearchParams(location.search).get('trip') || DEFAULT_TRIP).trim();

export async function loadTrip(id) {
  if (!ID_RE.test(id)) throw new TripError('Invalid trip id', `"${id}" is not a valid trip id. Use letters, numbers, "-" or "_".`);
  if (!window.jsyaml) throw new TripError('YAML parser unavailable', 'The js-yaml library failed to load. Check your internet connection.');
  let res;
  try { res = await fetch(`trips/${encodeURIComponent(id)}.yaml`, { cache: 'no-cache' }); }
  catch (e) { throw new TripError('Could not load trip', 'The trip file could not be fetched. If you opened index.html directly from disk, serve the folder over http (for example `python3 -m http.server`).'); }
  if (res.status === 404) throw new TripError('Trip not found', `There is no file trips/${id}.yaml.`);
  if (!res.ok) throw new TripError('Could not load trip', `Server responded with HTTP ${res.status}.`);
  let raw;
  // JSON_SCHEMA has no timestamp type, so dates stay strings and are validated by us.
  try { raw = window.jsyaml.load(await res.text(), { schema: window.jsyaml.JSON_SCHEMA }); }
  catch (e) { throw new TripError('Trip file is not valid YAML', e.message); }
  return normalize(raw, id);
}

const asISO = v => v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? '');
const isCoord = c => Array.isArray(c) && c.length === 2 && c.every(Number.isFinite);

function normalize(t, id) {
  const problems = [];
  if (!t || typeof t !== 'object') throw new TripError('Trip file is empty', 'Expected a YAML mapping at the top level.');
  t.id = t.id || id;
  t.startDate = asISO(t.startDate);
  if (!validISO(t.startDate)) problems.push('`startDate` must be a valid date like 2026-12-19.');
  if (!t.title) problems.push('`title` is required.');
  if (!t.places || typeof t.places !== 'object') problems.push('`places` is required (name → coords/kind).');
  if (!Array.isArray(t.days) || !t.days.length) problems.push('`days` must be a non-empty list.');
  if (problems.length) throw new TripError('Trip file is incomplete', 'Fix the following in the YAML:', problems);

  Object.entries(t.places).forEach(([n, p]) => {
    if (!isCoord(p?.coords)) problems.push(`places.${n}.coords must be [lat, lng].`);
    p.kind = ['overnight', 'stop', 'via'].includes(p.kind) ? p.kind : 'stop';
  });
  t.days.forEach((d, i) => {
    const w = `days[${i + 1}]`;
    if (!d.title) problems.push(`${w}.title is required.`);
    if (!d.weather || !isCoord(d.weather.coords) || !d.weather.tz) problems.push(`${w}.weather needs coords [lat, lng] and tz.`);
    d.stops = Array.isArray(d.stops) ? d.stops : [];
    d.route = Array.isArray(d.route) && d.route.length ? d.route : [d.from, d.to].filter(Boolean);
    d.route.forEach(n => { if (!t.places[n]) problems.push(`${w}.route references unknown place "${n}".`); });
    d.baseDate = isoDay(t.startDate, i);
  });
  (t.route || []).forEach(n => { if (!t.places[n]) problems.push(`route references unknown place "${n}".`); });
  (t.checklist || []).forEach((c, i) => { if (c.day && (c.day < 1 || c.day > t.days.length)) problems.push(`checklist[${i + 1}].day is outside 1–${t.days.length}.`); });
  if (problems.length) throw new TripError('Trip file has errors', 'Fix the following in the YAML:', problems);

  t.route = t.route?.length ? t.route : [...new Set(t.days.flatMap(d => d.route))];
  t.hero = t.hero || {};
  t.map = t.map || {};
  t.sections = t.sections || {};
  t.checklist = t.checklist || [];
  t.links = t.links || [];
  t.notes = t.notes || [];
  return t;
}
