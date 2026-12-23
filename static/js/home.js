// The first screen is a quiet moment of the story. Its button opens the journey, and then the visitor moves the camera by scrolling:
// nothing ever plays by itself. Whoever does not press the button scrolls straight on to the details.
import { Story, shots, total } from './story.js';
import TONES from './story-tones.js';
const box = document.querySelector('[data-story]'), stage = box.querySelector('.stage'), cv = stage.querySelector('canvas'), q = new URLSearchParams(location.search), test = q.has('t') || q.has('test'), root = document.documentElement;
const sheet = document.getElementById('after'), begin = sheet.querySelector('[data-start]'), skip = box.querySelector('.go');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, lines = [...box.querySelectorAll('[data-at]')], geo = box.querySelector('[data-geo]'), side = Math.min(screen.width, screen.height);
const HOLD = .35; // the last picture stays for a third of a screen
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rest = ms => new Promise(r => setTimeout(r, ms)); let S = null, open = false, opening = false, warmUp = () => {}, onOpen = () => {}, onFold = () => {};
root.style.overflowAnchor = 'none'; // the page corrects its own scroll position when the journey folds

/* ---------- open and fold ---------- */
const jump = y => scrollTo({ top: y, behavior: 'instant' }), top = el => el.getBoundingClientRect().top + scrollY;
async function start(from = 0, wait = 420) {
  if (open || opening) return; opening = true; warmUp(); box.classList.add('going'); sheet.classList.add('down'); if (scrollY > 2) scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' }); if (!calm) await rest(wait);
  open = true; opening = false; box.classList.remove('going'); box.classList.add('open'); if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (S) { jump(0); onOpen(from); skip.focus({ preventScroll: true }); } else { const w = box.querySelector('.plates'); scrollTo({ top: top(w) - 70, behavior: calm ? 'instant' : 'smooth' }); w.focus({ preventScroll: true }); }
}
function fold(go) { // go: straight to the details. Otherwise the visitor is already there and must not notice anything
  if (!open) return; const y = scrollY, h = box.offsetHeight; open = false; box.classList.remove('open'); sheet.classList.remove('down'); if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
  jump(go ? top(sheet) : y - (h - box.offsetHeight)); onFold(); if (go) sheet.focus({ preventScroll: true });
}
function leave() { if (!open) return; if (calm || !document.startViewTransition) return fold(true); root.classList.add('rise'); const v = document.startViewTransition(() => fold(true)); v.ready.catch(() => {}); v.finished.catch(() => {}).then(() => root.classList.remove('rise')); }
begin.addEventListener('click', () => start());
for (const a of box.querySelectorAll('[data-skip]')) a.addEventListener('click', e => { e.preventDefault(); leave(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && open && !document.querySelector('.bar.open')) leave(); });
// once the journey lies above the screen and nothing moves, it folds back to a single screen: the way up is short again
let still = 0, finger = false; const settle = () => { clearTimeout(still); if (open) still = setTimeout(() => { if (open && !finger && box.getBoundingClientRect().bottom < -40) fold(false); }, 260); };
addEventListener('scroll', settle, { passive: true }); addEventListener('touchstart', () => finger = true, { passive: true }); for (const n of ['touchend', 'touchcancel']) addEventListener(n, e => { finger = e.touches.length > 0; settle(); }, { passive: true });

/* ---------- 3D or still pictures ---------- */
// A phone whose graphics give up gets the still pictures for a while instead of trying again for ever.
const memo = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch (e) {} return null; }, plain = () => memo('plain', Date.now() + 6e5);
if (side < 600 && memo('busy')) { memo('busy', 0); plain(); } // the last visit broke off in the middle of the journey: the phone ran out of memory
if (!calm && !(memo('plain') > Date.now()) && 'DecompressionStream' in window) try { S = Story(cv, { keep: test, small: side < 600 }); } catch (e) { console.error(e); }
if (!S) { // no 3D here, or the visitor asked for less motion: the same story as still pictures, also behind the button
  box.classList.add('flat'); const w = document.createElement('div'); w.className = 'plates'; w.tabIndex = -1;
  for (const l of lines) if (l.dataset.pic) { const f = document.createElement('figure'), i = new Image(1600, 900); i.loading = 'lazy'; i.alt = l.dataset.alt; i.src = new URL(`../story/still/${l.dataset.pic}.webp`, import.meta.url); i.style.objectPosition = (l.dataset.x || 50) + '% 50%'; const c = document.createElement('figcaption'); c.textContent = l.textContent; f.append(i, c); w.append(f); }
  stage.after(w); w.append(box.querySelector('.last'));
} else {
  box.classList.add('live'); box.style.setProperty('--len', (total * (innerWidth < 760 ? .6 : .7) + HOLD).toFixed(2));
  const at = {}; for (const s of shots) at[s.id] = s; for (const l of lines) { const [id, a, b] = (innerWidth < innerHeight && l.dataset.tall || l.dataset.at).split(' '), s = at[id]; l.a = s.t0 + a * s.len; l.b = s.t0 + b * s.len; }
  // [story time, latitude, longitude]: home near Mumbai, then a university town in Russia, then home again
  const HOME = [19.187, 72.974], AWAY = [56.859, 35.918], T = id => at[id].t0, trip = [[0, ...HOME], [T('s08b') + .6, ...HOME], [T('s10') + .1, ...AWAY], [T('s13') + 1.0, ...AWAY], [T('s14') + .35, ...HOME], [total, ...HOME]];
  const place = t => { let i = 0; while (i < trip.length - 2 && t > trip[i + 1][0]) i++; const a = trip[i], b = trip[i + 1], k = clamp((t - a[0]) / (b[0] - a[0])); return (a[1] + (b[1] - a[1]) * k).toFixed(3) + '° N, ' + (a[2] + (b[2] - a[2]) * k).toFixed(3) + '° E'; };
  let dpr = Math.min(devicePixelRatio || 1, 2), W = 0, H = 0; const fit = () => { const r = stage.getBoundingClientRect(); W = r.width; H = r.height; const cap = Math.min(1, Math.sqrt(5.2e6 / (W * H * dpr * dpr))); S.size(Math.round(W * dpr * cap), Math.round(H * dpr * cap)); };
  let fresh = false; new ResizeObserver(() => fresh = true).observe(stage); fit(); // a new size empties the canvas, so it waits for the next drawing
  const way = () => Math.max(1, box.offsetHeight - H * (1 + HOLD)), goal = () => open ? clamp(-box.getBoundingClientRect().top / way()) * total : 0;
  let t = q.has('t') ? +q.get('t') : 0, v = 0, last = 0, mx = 0, my = 0, tx = 0, ty = 0, shown = false, held = q.has('t'), text = '', slow = 0, pace = .016, was = 0, full = 0, tried = 0, seen = true, warm = false, late = 0, waiting = false, ahead = 0; const ink = {}, NOTE = 'Loading the next scene';
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = (e.clientX / innerWidth - .5) * 2; ty = -(e.clientY / innerHeight - .5) * 2; } }, { passive: true });
  const flag = (n, on) => { if (ink[n] !== on) { ink[n] = on; box.classList.toggle(n, on); } }, bright = (l, t) => l.some(([a, b]) => t >= a && t < b);
  const words = t => { for (const l of lines) { const o = clamp(Math.min(t - l.a, l.b - t) / .1 + (l.a === 0 && t < l.b ? 1 : 0)); if (o !== l.o) { l.o = o; l.style.opacity = o; l.style.visibility = o ? 'visible' : 'hidden'; } }
    const g = waiting ? NOTE : place(t), m = W < H ? TONES.tall : TONES.wide; if (g !== text) geo.textContent = text = g; flag('begun', t > .12); flag('ended', t > at.s15.t0 + .35 * at.s15.len); flag('ink-foot', bright(m.foot, t)); flag('ink-side', bright(m.side, t)); };
  warmUp = () => { warm = true; S.begin(); };
  onOpen = from => { t = from; v = 0; if (from) jump(from / total * way()); if (side < 600) busy(); };
  onFold = () => { t = 0; v = 0; warm = false; shown = false; box.classList.remove('drawn'); S.rest(); S.around(0, 0, 0); memo('busy', 0); };
  for (const n of ['pointerenter', 'focus', 'touchstart']) begin.addEventListener(n, warmUp, { passive: true }); // the next rooms load when somebody reaches for the button, not before
  const step = now => { const real = last ? Math.min(.3, (now - last) / 1000 || .016) : .016, dt = Math.min(.05, real); last = now; if (fresh) { fresh = false; fit(); }
    if (!held) { const g = goal(), w = 11; if (Math.abs(g - t) > 6) { t = g; v = 0; } v += (w * w * (g - t) - 2 * w * v) * dt; const n = clamp(t + v * dt, 0, total); const go = S.can(n); if (!shown || go) t = n; else v = 0; late = go || !open ? 0 : late + real; waiting = late > .45; } // a critically damped spring; it waits at the door until the next room is there
    mx += (tx - mx) * Math.min(1, dt * 3); my += (ty - my) * Math.min(1, dt * 3); warm || held ? S.around(t, 3, 1, v) : S.around(t, 0, 0); S.pump(Math.abs(v) > 3 ? 0 : Math.abs(v) > .15 ? 1 : 3);
    if (S.can(t)) { const s = now / 1000; S.draw(t, mx + Math.sin(s * .5) * .12, my + Math.sin(s * .37 + 1) * .12, s); if (!shown) { shown = true; box.classList.add('drawn'); if (!ahead) ahead = setTimeout(() => { const n = navigator.connection; if (seen && !document.hidden && !n?.saveData && !/2g|3g/.test(n?.effectiveType)) S.early(); }, 1600); } words(t); } else if (waiting && text !== NOTE) geo.textContent = text = NOTE;
    // too slow for 40 frames: draw fewer pixels. If that does not help (battery saver holds every page at 30 frames) go back to sharp and leave it; below 22 frames the phone is simply slow and keeps the lighter picture
    pace += (real - pace) * .2; if (was) { if (++tried > 45) { if (pace > was * .85 && pace < .045) { dpr = full; fresh = true; slow = -1e9; } was = 0; } } else if (real > .03) { if ((slow += real / .03) > 40 && dpr > 1) { was = pace; full = dpr; tried = slow = 0; dpr = Math.max(1, dpr - .5); fresh = true; } } else slow = Math.max(slow < -1 ? slow : 0, slow - .5);
    if (seen) raf = requestAnimationFrame(step); };
  let raf = 0; new IntersectionObserver(([e]) => { const on = e.isIntersecting; if (on === seen && raf) return; seen = on; cancelAnimationFrame(raf); raf = 0; if (on) { last = 0; raf = requestAnimationFrame(step); } }, { rootMargin: '20%' }).observe(box);
  cv.addEventListener('webglcontextlost', () => { if (Date.now() - memo('lost') < 12e4) plain(); memo('lost', Date.now()); memo('back', open ? Math.max(t, .01).toFixed(2) : 0); location.reload(); });
  const busy = () => memo('busy', !open || document.hidden ? 0 : 1); if (side < 600) { document.addEventListener('visibilitychange', busy); addEventListener('pageshow', busy); addEventListener('pagehide', () => memo('busy', 0)); }
  if (test) window.story = { S, shots, total, start, fold, leave, way, async seek(x) { held = true; S.still(true); t = x; S.around(t, 1, 1); const i = S.need(t), need = [shots[i], shots[i + 1], shots[i + 2], shots[i - 1]].filter(Boolean).map(s => S.crisp(s.s)); let go = true; Promise.all(need).then(() => go = false); while (go) { S.pump(99); await new Promise(r => setTimeout(r, 4)); } const ok = S.draw(t, 0, 0, 2); words(t); return ok; }, free() { held = false; S.still(false); }, get t() { return t; }, get v() { return v; }, get open() { return open; }, get dpr() { return dpr; } };
}
const back = +memo('back'); if (back) { memo('back', 0); start(back, 0); } else if (location.hash === '#journey') start(0, 700);
