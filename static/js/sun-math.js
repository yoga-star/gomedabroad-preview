// Sunrise, sunset and civil twilight from latitude, longitude and the local clock (NOAA's equations), and distance from Thane.
const R = Math.PI / 180;
export function day(lat, lon, utc, month, date, year = 2026) {
  const n = Math.round((Date.UTC(year, month - 1, date) - Date.UTC(year, 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (n - 1);
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const d = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const noon = 720 - 4 * lon - eq + utc * 60, half = z => { const c = Math.cos(z * R) / (Math.cos(lat * R) * Math.cos(d)) - Math.tan(lat * R) * Math.tan(d); return c <= -1 ? 720 : c >= 1 ? 0 : 4 * Math.acos(c) / R; };
  const h = half(90.833), t = half(96); return { rise: noon - h, set: noon + h, dawn: noon - t, dusk: noon + t, noon, length: 2 * h };
}
export const clock = m => { const x = Math.round((m + 1440) % 1440), h = Math.floor(x / 60); return (h % 12 || 12) + ':' + String(x % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
export const span = m => { const x = Math.round(m), h = Math.floor(x / 60), r = x % 60; return r ? h + ' h ' + r + ' min' : h + ' hours'; };
export const HOME = { lat: 19.187, lon: 72.974, utc: 5.5 };
export function km(a, b) { const p = Math.sin((b.lat - a.lat) * R / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin((b.lon - a.lon) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(p)); }
