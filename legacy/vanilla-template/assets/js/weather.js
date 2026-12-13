// Sunrise/sunset (local maths) + Open-Meteo forecast / historical climate, rendered into each day's #dayweather-N panel.
import { $, } from './util.js';
import { isoDay, sunTimes, localClock, monthName, DAYMS } from './dates.js';

const CLIMATE_PREFIX = 'southwest-climate-v1:';   // shared cache key (location + month/day only; not trip specific)
const FORECAST_DAYS = 15;                          // Open-Meteo forecast horizon (today + 15)

function weatherCodeName(c) {
  if (c == null) return 'Conditions unavailable';
  if (c === 0) return 'Clear';
  if ([1, 2].includes(c)) return 'Mainly clear / partly cloudy';
  if (c === 3) return 'Overcast';
  if ([45, 48].includes(c)) return 'Fog';
  if ([51, 53, 55, 56, 57].includes(c)) return 'Drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(c)) return 'Rain / showers';
  if ([71, 73, 75, 77, 85, 86].includes(c)) return 'Snow';
  if ([95, 96, 99].includes(c)) return 'Thunderstorms';
  return 'Mixed conditions';
}

async function fetchJSON(url, timeout = 17000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), timeout);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error('Weather service HTTP ' + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
function cacheGet(k, maxAge) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && Date.now() - v.ts < maxAge ? v.value : null; } catch { return null; } }
function cachePut(k, value) { try { localStorage.setItem(k, JSON.stringify({ ts: Date.now(), value })); } catch { /* ignore */ } }

const climateKey = d => CLIMATE_PREFIX + d.weather.coords.join(',') + ':' + d.date.slice(5);

export function createWeather(trip) {
  const days = trip.days;
  const cache = new Map();
  let seq = 0;

  async function getForecast(day) {
    const [lat, lng] = day.weather.coords;
    const k = 'forecast:' + day.date + ':' + lat + ',' + lng, old = cache.get(k);
    if (old && Date.now() - old.ts < 2 * 3600000) return old.value;
    const par = new URLSearchParams({ latitude: lat, longitude: lng, start_date: day.date, end_date: day.date, timezone: day.weather.tz, temperature_unit: 'fahrenheit', precipitation_unit: 'inch', daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,weather_code' });
    const json = await fetchJSON('https://api.open-meteo.com/v1/forecast?' + par);
    if (!json.daily?.time?.length) throw Error('No daily forecast available');
    const r = { high: json.daily.temperature_2m_max?.[0], low: json.daily.temperature_2m_min?.[0], rainChance: json.daily.precipitation_probability_max?.[0], rainAmount: json.daily.precipitation_sum?.[0], condition: weatherCodeName(json.daily.weather_code?.[0]), kind: 'Forecast', source: 'Open-Meteo forecast' };
    cache.set(k, { ts: Date.now(), value: r });
    return r;
  }

  // 7-year historical sample around the chosen month/day; wet-day frequency is NOT a forecast probability.
  async function getTypical(day) {
    const k = climateKey(day), cached = cacheGet(k, 30 * 86400000);
    if (cached) return cached;
    const [lat, lng] = day.weather.coords;
    const params = new URLSearchParams({ latitude: lat, longitude: lng, start_date: '2019-01-01', end_date: '2025-12-31', timezone: day.weather.tz, temperature_unit: 'fahrenheit', precipitation_unit: 'inch', daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum' });
    const j = await fetchJSON('https://archive-api.open-meteo.com/v1/archive?' + params, 22000);
    const arr = j.daily; if (!arr?.time) throw Error('No climate records available');
    const samples = [];
    for (let i = 0; i < arr.time.length; i++) {
      const year = arr.time[i].slice(0, 4), dt = new Date(year + '-' + day.date.slice(5) + 'T12:00:00Z');
      if (!Number.isFinite(+dt)) continue;
      if (Math.abs((new Date(arr.time[i] + 'T12:00:00Z') - dt) / DAYMS) > 7) continue;
      const hi = arr.temperature_2m_max?.[i], lo = arr.temperature_2m_min?.[i], rain = arr.precipitation_sum?.[i];
      if (Number.isFinite(hi) && Number.isFinite(lo)) samples.push({ hi, lo, rain });
    }
    if (!samples.length) throw Error('No matching climate samples');
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    const wet = samples.filter(s => Number.isFinite(s.rain));
    const res = { kind: 'Historical typical', high: Math.round(avg(samples.map(x => x.hi))), low: Math.round(avg(samples.map(x => x.lo))), wetFrequency: wet.length ? Math.round(100 * wet.filter(x => x.rain >= 0.04).length / wet.length) : null, source: 'Open-Meteo historical 2019–2025 ±7 days', condition: 'Historical average, not a forecast' };
    cachePut(k, res);
    return res;
  }

  function renderSun(day, i) {
    const p = $('#dayweather-' + i); if (!p) return;
    const t = sunTimes(day.date, ...day.weather.coords);
    $('.sunrise-val', p).textContent = t ? localClock(t.sunrise, day.weather.tz) : 'Unavailable';
    $('.sunset-val', p).textContent = t ? localClock(t.sunset, day.weather.tz) : 'Unavailable';
  }

  function renderWeather(day, i, w) {
    const p = $('#dayweather-' + i); if (!p) return;
    const temp = $('.temperature-val', p), second = $('.precip-val', p), detail = $('.temperature-note', p), rainNote = $('.precip-note', p), status = $('.sun-status', p);
    if (!w) { temp.textContent = 'Unavailable'; second.textContent = '—'; detail.textContent = 'Weather service unavailable'; rainNote.textContent = 'Try refresh'; status.textContent = 'Sunrise/sunset calculated locally · Weather could not be loaded'; return; }
    temp.textContent = Math.round(w.high) + '° / ' + Math.round(w.low) + '°F';
    detail.textContent = Math.round((w.high - 32) * 5 / 9) + '° / ' + Math.round((w.low - 32) * 5 / 9) + '°C · ' + day.weather.label;
    if (w.kind === 'Forecast') {
      second.textContent = w.rainChance == null ? 'Not available' : Math.round(w.rainChance) + '%';
      rainNote.textContent = w.condition + (w.rainAmount == null ? '' : ' · ' + w.rainAmount.toFixed(2) + ' in predicted precipitation');
      status.textContent = 'Live forecast · ' + w.source + ' · Sunrise/sunset calculated locally';
    } else {
      second.textContent = w.wetFrequency == null ? '—' : w.wetFrequency + '%';
      rainNote.textContent = 'Historical wet-day frequency, NOT a rain forecast';
      status.textContent = w.source + ' · Typical conditions, NOT a forecast · Sunrise/sunset calculated locally';
    }
  }

  // Offline estimate from the trip file's `normals`, only valid while the selected date is in the planned month.
  const sameMonthAsPlan = d => d.date.slice(5, 7) === d.baseDate.slice(5, 7) && !!d.weather.normals;
  const fallbackFor = (d, source) => sameMonthAsPlan(d) ? { kind: 'Historical fallback', high: d.weather.normals.high, low: d.weather.normals.low, wetFrequency: null, source } : null;

  async function update(force = false) {
    const mySeq = ++seq, msg = $('#weatherGeneralStatus');
    msg.textContent = 'Updating daylight and weather…';
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const v = Object.fromEntries(parts.map(p => [p.type, p.value]));
    const today = `${v.year}-${v.month}-${v.day}`, forecastEnd = isoDay(today, FORECAST_DAYS);
    if (force) { cache.clear(); days.forEach(d => { try { localStorage.removeItem(climateKey(d)); } catch { /* ignore */ } }); }
    let completed = 0, failures = 0, cursor = 0;
    const workers = Array.from({ length: 3 }, async () => {
      while (cursor < days.length) {
        const i = cursor++, d = days[i];
        renderSun(d, i);
        const useForecast = d.date >= today && d.date <= forecastEnd;
        const panel = $('#dayweather-' + i);
        if (panel) {
          renderWeather(d, i, fallbackFor(d, `${monthName(d.date)} climate estimate (loading 2019–2025 data)`));
          $('.sun-status', panel).textContent = 'Fetching ' + (useForecast ? 'forecast' : 'historical climate') + ' data…';
        }
        try {
          const w = useForecast ? await getForecast(d) : await getTypical(d);
          if (mySeq !== seq) return;
          renderWeather(d, i, w);
        } catch (e) {
          console.warn('Weather error:', d.date, e); failures++;
          if (mySeq !== seq) return;
          renderWeather(d, i, fallbackFor(d, `Offline ${monthName(d.date)} climate estimate`));
        }
        completed++;
        if (mySeq === seq) msg.textContent = `Weather updated ${completed}/${days.length} days${failures ? ' · ' + failures + ' using fallback' : ''}`;
      }
    });
    await Promise.all(workers);
    if (mySeq === seq) msg.textContent = failures ? `Updated ${completed} days · ${failures} weather lookups unavailable; see labels below` : `Updated all ${completed} days · forecasts refresh on reload (up to 2-hour in-memory cache)`;
  }
  return { update };
}
