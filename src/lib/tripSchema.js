// Trip YAML parsing, validation and normalisation.
// Shared by the browser (runtime rendering) and Node (build-time index + `npm run validate`),
// so it must stay free of DOM, React and bundler-specific globals.
import { load, JSON_SCHEMA } from 'js-yaml';
import { validISO, isoDay } from './dates.js';

export const TRIP_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
export const PLACE_KINDS = ['overnight', 'stop', 'via'];

export class TripError extends Error {
  constructor(title, detail = '', problems = []) {
    super(title);
    this.name = 'TripError';
    this.title = title;
    this.detail = detail;
    this.problems = problems;
  }
}

export function parseTripYaml(text, id) {
  let raw;
  // JSON_SCHEMA has no timestamp type: dates stay strings and are validated below.
  try { raw = load(text, { schema: JSON_SCHEMA }); }
  catch (e) { throw new TripError('Trip file is not valid YAML', e.message); }
  return normalizeTrip(raw, id);
}

const isCoord = c => Array.isArray(c) && c.length === 2 && c.every(Number.isFinite);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

/** Validate and fill defaults. Returns a new object; throws TripError listing every problem found. */
export function normalizeTrip(input, id) {
  if (!isObj(input)) throw new TripError('Trip file is empty', 'Expected a YAML mapping at the top level.');
  const t = structuredClone(input);
  const problems = [];

  if (t.id != null && String(t.id) !== id) problems.push(`\`id\` ("${t.id}") must match the file name ("${id}").`);
  t.id = id;
  if (!t.title) problems.push('`title` is required.');
  if (!validISO(t.startDate)) problems.push('`startDate` must be a valid date like 2026-12-19.');
  if (!isObj(t.places)) problems.push('`places` is required (name → {coords, kind}).');
  if (!Array.isArray(t.days) || !t.days.length) problems.push('`days` must be a non-empty list.');
  if (problems.length) throw new TripError('Trip file is incomplete', 'Fix the following in the YAML:', problems);

  for (const [name, p] of Object.entries(t.places)) {
    if (!isObj(p) || !isCoord(p.coords)) { problems.push(`places.${name}.coords must be [lat, lng].`); continue; }
    p.kind = PLACE_KINDS.includes(p.kind) ? p.kind : 'stop';
  }
  t.days = t.days.map((d, i) => {
    const where = `days[${i + 1}]`;
    if (!isObj(d)) { problems.push(`${where} must be a mapping.`); return {}; }
    if (!d.title) problems.push(`${where}.title is required.`);
    if (!isObj(d.weather) || !isCoord(d.weather.coords) || !d.weather.tz) problems.push(`${where}.weather needs coords [lat, lng] and tz.`);
    const route = Array.isArray(d.route) && d.route.length ? d.route : [d.from, d.to].filter(Boolean);
    route.forEach(n => { if (!t.places[n]) problems.push(`${where}.route references unknown place "${n}".`); });
    return { ...d, stops: Array.isArray(d.stops) ? d.stops : [], route, baseDate: isoDay(t.startDate, i) };
  });
  (t.route || []).forEach(n => { if (!t.places[n]) problems.push(`route references unknown place "${n}".`); });
  (t.checklist || []).forEach((c, i) => {
    if (!c?.text) problems.push(`checklist[${i + 1}].text is required.`);
    if (c?.day != null && !(Number.isInteger(c.day) && c.day >= 1 && c.day <= t.days.length)) problems.push(`checklist[${i + 1}].day must be 1–${t.days.length}.`);
  });
  if (problems.length) throw new TripError('Trip file has errors', 'Fix the following in the YAML:', problems);

  t.route = t.route?.length ? t.route : [...new Set(t.days.flatMap(d => d.route))];
  t.endDate = isoDay(t.startDate, t.days.length - 1);
  t.hero = t.hero || {};
  t.map = t.map || {};
  t.sections = t.sections || {};
  t.card = t.card || {};
  t.checklist = t.checklist || [];
  t.links = t.links || [];
  t.notes = t.notes || [];
  t.draft = t.draft === true;
  return t;
}

/** The lightweight record shown on the landing page (written to trips/index.json at build time). */
export function summarizeTrip(t) {
  return {
    id: t.id,
    title: t.card.title || t.title,
    summary: t.card.summary || t.hero.summary || t.description || '',
    image: t.card.image || t.hero.image?.url || t.photos?.fallback || null,
    imageAlt: t.card.imageAlt || t.hero.image?.alt || '',
    icon: t.brand?.icon || null,
    startDate: t.startDate,
    endDate: t.endDate,
    days: t.days.length,
    from: t.days[0].from || null,
    stats: (t.stats || []).slice(0, 4),
    tags: t.card.tags || [],
  };
}
