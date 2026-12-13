// Open-Meteo forecast + historical climate lookups (data only; rendering lives in DayWeather).
import { isoDay, todayIn, monthName, DAYMS } from './dates.js';

const CLIMATE_PREFIX = 'southwest-climate-v1:'; // localStorage key prefix, keyed by location + month/day (shared across trips)
const FORECAST_HORIZON = 15;                    // forecast API covers today + 15 days
export const WEATHER_CLOCK_TZ = 'America/Los_Angeles';

const forecastCache = new Map();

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
  try {
    const r = await fetch(url, { signal: c.signal });
    if (!r.ok) throw new Error('Weather service HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
const storeGet = (k, maxAge) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && Date.now() - v.ts < maxAge ? v.value : null; } catch { return null; } };
const storePut = (k, value) => { try { localStorage.setItem(k, JSON.stringify({ ts: Date.now(), value })); } catch { /* storage unavailable */ } };
const climateKey = d => CLIMATE_PREFIX + d.weather.coords.join(',') + ':' + d.date.slice(5);

/** 'forecast' when the date is inside the forecast window, otherwise 'historical'. */
export function weatherMode(date, today = todayIn(WEATHER_CLOCK_TZ)) {
  return date >= today && date <= isoDay(today, FORECAST_HORIZON) ? 'forecast' : 'historical';
}

export function clearWeatherCaches(days) {
  forecastCache.clear();
  days.forEach(d => { try { localStorage.removeItem(climateKey(d)); } catch { /* ignore */ } });
}

/** Offline estimate from the trip file's `normals`; only valid while the selected date stays in the planned month. */
export function fallbackWeather(day, phase) {
  const n = day.weather.normals;
  if (!n || day.date.slice(5, 7) !== day.baseDate.slice(5, 7)) return null;
  const source = phase === 'loading' ? `${monthName(day.date)} climate estimate (loading 2019–2025 data)` : `Offline ${monthName(day.date)} climate estimate`;
  return { kind: 'Historical fallback', high: n.high, low: n.low, wetFrequency: null, source };
}

async function getForecast(day) {
  const [lat, lng] = day.weather.coords;
  const k = `${day.date}:${lat},${lng}`, hit = forecastCache.get(k);
  if (hit && Date.now() - hit.ts < 2 * 3600000) return hit.value;
  const q = new URLSearchParams({ latitude: lat, longitude: lng, start_date: day.date, end_date: day.date, timezone: day.weather.tz, temperature_unit: 'fahrenheit', precipitation_unit: 'inch', daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,weather_code' });
  const json = await fetchJSON('https://api.open-meteo.com/v1/forecast?' + q);
  const d = json.daily;
  if (!d?.time?.length) throw new Error('No daily forecast available');
  const value = { kind: 'Forecast', high: d.temperature_2m_max?.[0], low: d.temperature_2m_min?.[0], rainChance: d.precipitation_probability_max?.[0], rainAmount: d.precipitation_sum?.[0], condition: weatherCodeName(d.weather_code?.[0]), source: 'Open-Meteo forecast' };
  forecastCache.set(k, { ts: Date.now(), value });
  return value;
}

// 7-year historical sample around the chosen month/day; wet-day frequency is NOT a forecast probability.
async function getTypical(day) {
  const k = climateKey(day), cached = storeGet(k, 30 * DAYMS);
  if (cached) return cached;
  const [lat, lng] = day.weather.coords;
  const q = new URLSearchParams({ latitude: lat, longitude: lng, start_date: '2019-01-01', end_date: '2025-12-31', timezone: day.weather.tz, temperature_unit: 'fahrenheit', precipitation_unit: 'inch', daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum' });
  const { daily: a } = await fetchJSON('https://archive-api.open-meteo.com/v1/archive?' + q, 22000);
  if (!a?.time) throw new Error('No climate records available');
  const samples = [];
  for (let i = 0; i < a.time.length; i++) {
    const anchor = new Date(a.time[i].slice(0, 4) + '-' + day.date.slice(5) + 'T12:00:00Z');
    if (!Number.isFinite(+anchor)) continue;
    if (Math.abs((new Date(a.time[i] + 'T12:00:00Z') - anchor) / DAYMS) > 7) continue;
    const hi = a.temperature_2m_max?.[i], lo = a.temperature_2m_min?.[i], rain = a.precipitation_sum?.[i];
    if (Number.isFinite(hi) && Number.isFinite(lo)) samples.push({ hi, lo, rain });
  }
  if (!samples.length) throw new Error('No matching climate samples');
  const avg = xs => xs.reduce((x, y) => x + y, 0) / xs.length;
  const wet = samples.filter(s => Number.isFinite(s.rain));
  const value = { kind: 'Historical typical', high: Math.round(avg(samples.map(s => s.hi))), low: Math.round(avg(samples.map(s => s.lo))), wetFrequency: wet.length ? Math.round(100 * wet.filter(s => s.rain >= 0.04).length / wet.length) : null, source: 'Open-Meteo historical 2019–2025 ±7 days', condition: 'Historical average, not a forecast' };
  storePut(k, value);
  return value;
}

export const loadDayWeather = (day, mode) => (mode === 'forecast' ? getForecast(day) : getTypical(day));
