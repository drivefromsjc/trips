// Bootstrap: ?trip=<id> → trips/<id>.yaml → render page.
import { $, $$, esc } from './util.js';
import { validISO } from './dates.js';
import { getTripId, loadTrip, TripError, DEFAULT_TRIP } from './loader.js';
import { createStore } from './state.js';
import { applyTripStart, renderChrome, renderDays, paintDates, renderChecklist } from './render.js';
import { createWeather } from './weather.js';
import { initPhotos } from './photos.js';
import { createTripMap } from './tripmap.js';

function showError(err) {
  const e = err instanceof TripError ? err : new TripError('Something went wrong', err?.message || String(err));
  document.title = e.title + ' — Trip guide';
  document.body.classList.remove('is-loading'); document.body.classList.add('has-error');
  $('#appStatus').innerHTML = `<div class="status-card"><div class="eyebrow">Trip guide</div><h1 class="serif">${esc(e.title)}</h1><p>${esc(e.detail || '')}</p>`
    + (e.problems.length ? `<ul>${e.problems.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : '')
    + `<p><a class="pillbtn" href="?trip=${DEFAULT_TRIP}">Open the ${esc(DEFAULT_TRIP)} trip</a></p></div>`;
  console.error(err);
}

async function boot() {
  const id = getTripId();
  let trip;
  try { trip = await loadTrip(id); } catch (e) { return showError(e); }
  try {
    const store = createStore(trip.id, trip.legacyStorage);
    applyTripStart(trip, store.getStart() || trip.startDate);

    renderChrome(trip);
    renderDays(trip);
    const checklist = renderChecklist(trip, store);
    paintDates(trip);
    document.body.classList.remove('is-loading');

    initPhotos(trip);
    createTripMap(trip);
    const weather = createWeather(trip);

    const input = $('#tripStartDate');
    const changeStart = iso => { applyTripStart(trip, iso); store.setStart(iso); paintDates(trip); checklist.repaint(); weather.update(); };
    input.addEventListener('change', e => { if (!validISO(e.target.value)) { e.target.value = trip.start; return; } changeStart(e.target.value); });
    $('#resetTripDate').addEventListener('click', () => changeStart(trip.startDate));
    $('#refreshWeather').addEventListener('click', () => weather.update(true));
    weather.update();

    // Scroll spy for the day navigation.
    const obs = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) $$('.daylink').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-15% 0px -68% 0px' });
    $$('.day-card').forEach(d => obs.observe(d));

    // Content is rendered after load, so honour a #hash deep link manually.
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  } catch (e) { showError(e); }
}
boot();
