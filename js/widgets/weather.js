// Weather from Open-Meteo (free, no API key). Cached for 30 minutes.
import * as store from '../store.js';
import { $, esc, icon, toast } from '../ui.js';
import { dotSVG, dotIcon } from '../lib/dotmatrix.js';

const TTL = 30 * 60 * 1000;
let card;
let root;
let loading = false;

function kindOf(code, isDay = 1) {
  if (code === 0) return { kind: isDay ? 'sun' : 'moon', label: isDay ? 'Clear' : 'Clear night' };
  if (code === 1) return { kind: isDay ? 'partly' : 'moon', label: 'Mostly clear' };
  if (code === 2) return { kind: 'partly', label: 'Partly cloudy' };
  if (code === 3) return { kind: 'cloud', label: 'Overcast' };
  if (code === 45 || code === 48) return { kind: 'fog', label: 'Fog' };
  if (code >= 51 && code <= 57) return { kind: 'rain', label: 'Drizzle' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { kind: 'rain', label: code >= 80 ? 'Showers' : 'Rain' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { kind: 'snow', label: 'Snow' };
  if (code >= 95) return { kind: 'storm', label: 'Thunderstorm' };
  return { kind: 'cloud', label: 'Cloudy' };
}

const iconPair = (kind, size = '') =>
  `<span class="wx-ico ${size} only-nothing">${dotIcon(kind)}</span><span class="wx-ico ${size} only-apple">${icon('wx-' + kind)}</span>`;

const cacheKey = (p, units) => `${p.lat.toFixed(2)},${p.lon.toFixed(2)},${units}`;

async function fetchForecast(p, units) {
  const params = new URLSearchParams({
    latitude: p.lat,
    longitude: p.lon,
    current: 'temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m',
    hourly: 'temperature_2m,weather_code,is_day',
    daily: 'temperature_2m_max,temperature_2m_min',
    forecast_days: '2',
    timezone: 'auto',
    temperature_unit: units === 'fahrenheit' ? 'fahrenheit' : 'celsius',
    wind_speed_unit: units === 'fahrenheit' ? 'mph' : 'kmh',
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!res.ok) throw new Error('Weather service error ' + res.status);
  return res.json();
}

export async function geocode(q) {
  const params = new URLSearchParams({ name: q, count: '5', language: navigator.language?.slice(0, 2) || 'en', format: 'json' });
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
  if (!res.ok) throw new Error('Search failed');
  const data = await res.json();
  return (data.results || []).map((r) => ({
    name: r.name,
    detail: [r.admin1, r.country].filter(Boolean).join(', '),
    lat: r.latitude,
    lon: r.longitude,
  }));
}

export function setPlace(p) {
  store.set('place', p ? { name: p.name, lat: +p.lat, lon: +p.lon } : null, { delay: 0 });
}

export function useMyLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Location is not available in this browser'));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPlace({ name: 'Current location', lat: pos.coords.latitude, lon: pos.coords.longitude });
        resolve();
      },
      (err) => reject(new Error(err.code === 1 ? 'Location permission was denied' : 'Could not get your location')),
      { timeout: 10000, maximumAge: 30 * 60 * 1000 }
    );
  });
}

function header(extra = '') {
  return `<header class="card-h">
      <h2 class="card-title" id="t-weather">Weather</h2>
      ${extra}
    </header>`;
}

function renderEmpty() {
  root.innerHTML = `${header()}
    <div class="wx-empty">
      ${iconPair('partly', 'lg')}
      <p>Add a place to see the weather here.</p>
      <div class="btn-row center">
        <button type="button" class="btn" data-act="locate">${icon('pin')}Use my location</button>
        <button type="button" class="btn ghost" data-act="city">Pick a city</button>
      </div>
    </div>`;
}

function renderLoading(place) {
  root.innerHTML = `${header()}
    <div class="wx-loading" aria-busy="true"><span class="loader" aria-hidden="true"><i></i><i></i><i></i></span><span class="muted small">Checking the sky over ${esc(place.name)}…</span></div>`;
}

function renderError(msg) {
  root.innerHTML = `${header(`<button type="button" class="icon-btn sm" data-act="refresh" aria-label="Try again">${icon('refresh')}</button>`)}
    <div class="wx-empty"><p>${esc(msg)}</p><button type="button" class="btn" data-act="refresh">Try again</button></div>`;
}

function render(data, place) {
  const u = store.get('units') === 'fahrenheit' ? 'F' : 'C';
  const cur = data.current;
  const k = kindOf(cur.weather_code, cur.is_day);
  const t = Math.round(cur.temperature_2m);
  const hi = Math.round(data.daily.temperature_2m_max[0]);
  const lo = Math.round(data.daily.temperature_2m_min[0]);
  const feels = Math.round(cur.apparent_temperature);
  const wind = Math.round(cur.wind_speed_10m);
  const windU = u === 'F' ? 'mph' : 'km/h';

  const start = data.hourly.time.findIndex((x) => x > cur.time);
  const hours = start < 0 ? [] : data.hourly.time.slice(start, start + 5).map((time, j) => {
    const i = start + j;
    const hk = kindOf(data.hourly.weather_code[i], data.hourly.is_day[i]);
    const hr = +time.slice(11, 13);
    const label = store.get('clock24') ? `${String(hr).padStart(2, '0')}` : `${hr % 12 || 12}${hr < 12 ? 'a' : 'p'}`;
    return `<li><span class="muted">${label}</span>${iconPair(hk.kind, 'sm')}<b>${Math.round(data.hourly.temperature_2m[i])}°</b></li>`;
  });

  root.innerHTML = `${header(`<button type="button" class="icon-btn sm" data-act="refresh" aria-label="Refresh weather" title="Refresh">${icon('refresh')}</button>`)}
    <div class="wx">
      <div class="wx-now">
        ${iconPair(k.kind, 'lg')}
        <div class="wx-main">
          <div class="wx-temp" aria-label="${t} degrees">
            <span class="only-nothing">${dotSVG(`${t}°`)}</span>
            <span class="only-apple">${t}°</span>
          </div>
          <div class="wx-desc">${esc(k.label)}</div>
        </div>
      </div>
      <p class="wx-meta">H ${hi}° · L ${lo}° · Feels ${feels}° · Wind ${wind} ${windU}</p>
      ${hours.length ? `<ol class="wx-hours" aria-label="Next hours">${hours.join('')}</ol>` : ''}
      <button type="button" class="wx-place linkish" data-act="city" title="Change location">${icon('pin')}${esc(place.name)}</button>
    </div>`;
}

export async function refreshWeather({ force = false } = {}) {
  const place = store.get('place');
  if (!place) return renderEmpty();
  const units = store.get('units');
  const key = cacheKey(place, units);
  const cached = store.get('weather');
  if (!force && cached && cached.key === key && Date.now() - cached.at < TTL) {
    return render(cached.data, place);
  }
  if (loading) return;
  loading = true;
  if (!(cached && cached.key === key)) renderLoading(place);
  try {
    const data = await fetchForecast(place, units);
    store.set('weather', { key, at: Date.now(), data });
    render(data, place);
  } catch (e) {
    if (cached && cached.key === key) render(cached.data, place);
    else renderError(navigator.onLine ? 'Could not load the weather right now.' : 'You seem to be offline.');
  } finally {
    loading = false;
  }
}

export function mountWeather(openSettings) {
  card = $('#w-weather');
  card.innerHTML = '<div class="card-root"></div>';
  root = card.firstElementChild;
  card.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'refresh') refreshWeather({ force: true });
    if (act === 'city') openSettings('weather');
    if (act === 'locate') {
      try { await useMyLocation(); } catch (err) { toast(err.message); }
    }
  });
  store.on('place', () => refreshWeather({ force: true }));
  store.on('units', () => refreshWeather());
  store.on('weather', () => {
    const c = store.get('weather');
    const p = store.get('place');
    if (c && p && c.key === cacheKey(p, store.get('units'))) render(c.data, p);
  });
  refreshWeather();
  setInterval(() => !document.hidden && refreshWeather(), 5 * 60 * 1000);
}
