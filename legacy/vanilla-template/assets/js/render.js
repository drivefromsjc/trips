// Turns a loaded trip into DOM. Every piece of trip-specific text comes from the trip file.
import { $, $$, esc, inline } from './util.js';
import { isoDay, localShortDate, localLongDate, localShortDateYear, localWeekday, dateRange } from './dates.js';

const DEFAULT_SECTIONS = {
  route: { eyebrow: '01 / The big picture', title: 'The route at a glance.', intro: 'Follow the journey on the map. Tap the markers to explore each stop.' },
  itinerary: { eyebrow: '02 / Daily journal', title: 'Every day has a story.', intro: 'Timed stops, places to see, date-specific sunrise and sunset, live forecasts when available, historical climate when not, and practical notes.' },
  essentials: { eyebrow: '03 / Before you go', title: 'A little planning goes a long way.', intro: 'Save the bookings, check conditions, and keep enough flexibility for the roads between the highlights.' },
};

export function directionsUrl(dir = {}) {
  if (dir.url) return dir.url;
  const p = new URLSearchParams({ api: '1', origin: dir.origin || '', destination: dir.destination || '', travelmode: 'driving' });
  if (dir.waypoints?.length) p.set('waypoints', dir.waypoints.join('|'));
  return 'https://www.google.com/maps/dir/?' + p;
}

/** Mutates trip.days[i] date fields for the chosen start date. */
export function applyTripStart(trip, iso) {
  trip.start = iso;
  trip.days.forEach((d, i) => {
    d.date = isoDay(iso, i);
    d.dateLabel = localShortDate(d.date);
    d.dateFull = localLongDate(d.date);
    d.dow = localWeekday(d.date);
  });
}

const tripRange = trip => dateRange(trip.days[0].date, trip.days[trip.days.length - 1].date);

/** Page-level content: head, brand, hero, stats, section headings, links, footer. Rendered once. */
export function renderChrome(trip) {
  const set = (sel, text) => { const el = $(sel); if (el) el.textContent = text ?? ''; };
  const html = (sel, h) => { const el = $(sel); if (el) el.innerHTML = h; };
  document.title = trip.title;
  $('meta[name="description"]')?.setAttribute('content', trip.description || trip.title);
  $('meta[name="theme-color"]')?.setAttribute('content', trip.themeColor || '#101d20');

  set('#brandIcon', trip.brand?.icon || '✳');   // header brand name is fixed in index.html
  set('#heroEyebrow', trip.hero.eyebrow || 'A road trip');
  html('#heroTitle', (trip.hero.headline || [trip.title]).map(inline).join('<br>'));
  set('#heroSummary', trip.hero.summary);
  set('#heroCta', trip.hero.cta || 'Explore the journey ↓');
  const img = trip.hero.image || {};
  if (img.url) { const el = $('#heroImage'); el.src = img.url; el.alt = img.alt || ''; } else $('#heroImage').remove();
  set('#heroCredit', img.credit || '');

  const stats = trip.stats || [
    { value: String(trip.days.length), label: 'Days exploring' },
    { value: String(new Set(trip.days.map(d => d.to)).size), label: 'Overnight stops' },
  ];
  $('#stats').style.setProperty('--stat-cols', stats.length);
  html('#stats', stats.map(s => `<div class="stat"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join(''));

  for (const key of ['route', 'itinerary', 'essentials']) {
    const s = { ...DEFAULT_SECTIONS[key], ...(trip.sections[key] || {}) };
    set(`#${key}Eyebrow`, s.eyebrow); set(`#${key}Title`, s.title); set(`#${key}Intro`, s.intro);
  }
  html('#officialLinks', trip.links.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join(''));
  html('#tripNotes', trip.notes.map(n => `<p>${inline(n)}</p>`).join(''));
  set('#footerText', trip.footer || 'Made for the journey'); set('#footerBrand', trip.brand?.name || trip.title);
}

/** Day nav, map-select options and day cards. Rendered once; dates are patched by paintDates(). */
export function renderDays(trip) {
  const nav = $('#dayNav'), cards = $('#dayCards'), select = $('#mapSelect');
  select.options[0].textContent = `Entire ${trip.days.length}-day route`;
  trip.days.forEach((d, i) => {
    const id = 'day-' + d.date, num = String(i + 1).padStart(2, '0');
    const a = document.createElement('a'); a.className = 'daylink'; a.href = '#' + id;
    a.innerHTML = `<span>${num}</span><b>${esc(d.dateLabel)}</b>${esc(d.to)}`; nav.appendChild(a);
    const opt = document.createElement('option'); opt.value = String(i); opt.textContent = `Day ${i + 1} · ${d.from} → ${d.to}`; select.appendChild(opt);

    const stops = d.stops.map(s => `<div class="stop ${['Highlight', 'Reservation'].includes(s.tag) ? 'highlight' : ''}"><div class="stop-time">${esc(s.time)} <span class="tag">${esc(s.tag)}</span></div><h4>${esc(s.title)}</h4><p>${esc(s.desc)}</p></div>`).join('');
    const rows = d.stops.map(s => `<tr><td>${esc(s.time)}</td><td>${esc(s.title)}</td></tr>`).join('');
    const art = document.createElement('article'); art.className = 'day-card'; art.id = id;
    art.innerHTML = `<div class="day-top"><div class="day-number">Day ${num} &nbsp;·&nbsp; ${esc(d.dow)}, ${esc(d.dateFull)}</div><h2>${esc(d.title)}</h2><div class="subregion">${esc(d.region)}</div><p class="lede">${esc(d.subtitle)}</p></div>`
      + `<div class="day-photo"><img loading="lazy" class="commons-photo" data-imgquery="${esc(d.image)}" ${d.imageFallback ? `data-fallback="${esc(d.imageFallback)}"` : ''} alt="Illustrative view: ${esc(d.image)}"><div class="photo-credit">Loading location photograph…</div></div>`
      + `<div class="meta-row"><div class="meta"><div class="meta-label">Start</div><strong>${esc(d.from)}</strong></div><div class="meta"><div class="meta-label">Overnight</div><strong>${esc(d.to)}</strong></div><div class="meta"><div class="meta-label">Drive</div><strong>${esc(d.drive)}</strong></div><div class="meta"><div class="meta-label">Distance</div><strong>${esc(d.distance)}</strong></div></div>`
      + `<div class="sunbox" id="dayweather-${i}"><div><span class="weatherlabel">☀ Sunrise</span><strong class="sunrise-val">…</strong><small>${esc(d.weather.tz)} local time</small></div><div><span class="weatherlabel">◐ Sunset</span><strong class="sunset-val">…</strong><small>Local time</small></div><div><span class="weatherlabel">↗ High / low</span><strong class="temperature-val">…</strong><small class="temperature-note">Loading weather…</small></div><div><span class="weatherlabel">☂ Rain likelihood / wet-day frequency</span><strong class="precip-val">…</strong><small class="precip-note">Waiting for data</small></div><p class="sun-status" aria-live="polite">Loading weather…</p></div>`
      + `<div class="day-body"><h3 class="body-title">The day, stop by stop</h3><div class="stops">${stops}</div><div class="tip"><strong>Travel note:</strong> ${esc(d.tip)}</div><div class="summary-head"><h3>Timeline summary</h3><a class="directions" href="${esc(directionsUrl(d.directions))}" target="_blank" rel="noopener">Driving directions ↗</a></div><table class="time-table"><tbody>${rows}</tbody></table><div class="overnight">⌂ Overnight · ${esc(d.to)}</div></div>`;
    cards.appendChild(art);
  });
}

/** Patch every date-dependent string in place after the start date changes. */
export function paintDates(trip) {
  const range = tripRange(trip);
  ['#heroDateRange', '#footerDateRange'].forEach(s => { $(s).textContent = range; });
  $('#plannedRange').textContent = dateRange(trip.days[0].baseDate, trip.days[trip.days.length - 1].baseDate);
  $('#resetTripDate').textContent = 'Reset to ' + localShortDateYear(trip.startDate);
  $('#tripStartDate').value = trip.start;
  $$('.day-card').forEach((card, i) => { const d = trip.days[i]; card.id = 'day-' + d.date; $('.day-number', card).textContent = `Day ${String(i + 1).padStart(2, '0')} · ${d.dow}, ${d.dateFull}`; });
  $$('.daylink').forEach((a, i) => { a.href = '#day-' + trip.days[i].date; $('b', a).textContent = trip.days[i].dateLabel; });
}

/** Checklist with `{date}` placeholders bound to a day (1-based `day` in the trip file). */
export function renderChecklist(trip, store) {
  const list = $('#checklist');
  let saved = store.getChecklist();
  const taskText = t => t.day ? t.text.replace('{date}', trip.days[t.day - 1].dateLabel) : t.text;
  function paint() {
    list.innerHTML = '';
    trip.checklist.forEach((t, i) => {
      const label = document.createElement('label');
      label.className = 'check-item ' + (saved.includes(i) ? 'checked' : '');
      label.innerHTML = `<input type="checkbox" ${saved.includes(i) ? 'checked' : ''}><span>${esc(taskText(t))}</span>`;
      label.querySelector('input').addEventListener('change', e => { saved = e.target.checked ? [...saved, i] : saved.filter(n => n !== i); store.setChecklist(saved); paint(); });
      list.appendChild(label);
    });
    $('#checkCount').textContent = `· ${saved.length}/${trip.checklist.length} done`;
  }
  paint();
  return { repaint: paint };
}
