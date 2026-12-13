#!/usr/bin/env node
// `npm run validate` — check every trip YAML without building. Exit code 1 on problems.
import { buildTripIndex } from '../tools/trips-catalogue.mjs';

const { index, problems } = await buildTripIndex(process.cwd());
for (const t of index.trips) console.log(`✓ ${t.id.padEnd(28)} ${t.days} days  ${t.startDate} → ${t.endDate}  ${t.title}`);
if (problems.length) {
  console.error('\n✗ ' + problems.join('\n✗ '));
  process.exit(1);
}
console.log(`\n${index.trips.length} trip(s) OK`);
