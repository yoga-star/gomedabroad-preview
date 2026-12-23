// Scroll from 21 December to 21 June: the window of daylight opens and the snow goes. Without motion both days simply stand under each other.
import { day, clock, span, HOME } from './sun-math.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (const box of document.querySelectorAll('[data-sun]')) {
  const [la, lo, u] = box.dataset.sun.split(',').map(Number), [a, b] = box.querySelectorAll('.day'), june = b.querySelector('img'), $ = k => a.querySelector(`[data-${k}]`), when = $('when'), long = $('long'), rise = $('rise'), set = $('set');
  for (const i of box.querySelectorAll('img')) i.loading = 'eager'; a.querySelector('.sky').append(june); b.remove(); box.classList.add('live');
  let x = -1, d0 = -1, raf = 0; const pc = m => clamp(m / 1440) * 100 + '%';
  const put = v => { const d = Math.round(v * 182), t = new Date(Date.UTC(2026, 11, 21 + d)); june.style.opacity = clamp((v * 182 - 92) / 34); if (d === d0) return; d0 = d;
    const s = day(la, lo, u, t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCFullYear()), h = day(HOME.lat, HOME.lon, HOME.utc, t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCFullYear()), z = a.style;
    z.setProperty('--a', pc(s.rise)); z.setProperty('--b', pc(s.set)); z.setProperty('--c', pc(s.dawn)); z.setProperty('--d', pc(s.dusk)); z.setProperty('--ta', pc(h.rise)); z.setProperty('--tb', pc(h.set));
    when.textContent = t.getUTCDate() + ' ' + M[t.getUTCMonth()]; long.textContent = span(s.length); rise.textContent = clock(s.rise); set.textContent = clock(s.set); };
  const goal = () => { const r = box.getBoundingClientRect(); return clamp((-r.top / (r.height - innerHeight) - .06) / .86); };
  const step = () => { const g = goal(); x = x < 0 ? g : x + (g - x) * .16; if (Math.abs(g - x) < .0008) x = g; put(x); raf = x === g ? 0 : requestAnimationFrame(step); };
  const wake = () => { if (!raf) raf = requestAnimationFrame(step); }; addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake); wake();
}
