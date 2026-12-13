// Bundler-independent trip catalogue logic (used by the webpack plugin and `npm run validate`).
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseTripYaml, summarizeTrip, TRIP_ID_RE } from '../src/lib/tripSchema.js';

export const TRIPS_DIR = 'public/trips';

const formatError = e => [e.title || e.message, e.detail, ...(e.problems || []).map(p => '  - ' + p)].filter(Boolean).join('\n    ');

/**
 * Parse + validate every trip file and build the landing-page catalogue.
 * Returns { index, problems }; `problems` lists every invalid file (nothing throws).
 */
export async function buildTripIndex(root) {
  const dir = path.join(root, TRIPS_DIR);
  const files = (await readdir(dir)).filter(f => /\.ya?ml$/i.test(f)).sort();
  const trips = [], problems = [];
  for (const file of files) {
    if (!file.endsWith('.yaml')) { problems.push(`${file}: rename to .yaml (pages request <id>.yaml)`); continue; }
    const id = file.slice(0, -'.yaml'.length);
    if (!TRIP_ID_RE.test(id)) { problems.push(`${file}: file name must be a trip id (letters, numbers, "-" or "_")`); continue; }
    try {
      const trip = parseTripYaml(await readFile(path.join(dir, file), 'utf8'), id);
      if (!trip.draft) trips.push(summarizeTrip(trip));
    } catch (e) {
      problems.push(`${file}: ${formatError(e)}`);
    }
  }
  trips.sort((a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title));
  return { index: { generatedAt: new Date().toISOString(), trips }, problems };
}
