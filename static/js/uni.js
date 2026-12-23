// The university list and its map: sort by any fact, and draw the way from Thane to the place you point at.
const rows = document.querySelector('[data-rows]'), items = [...rows.children], said = document.querySelector('[data-said]'), hint = said.textContent, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const facts = new Map(items.map(li => [li, JSON.parse(li.dataset.k)])); let on = null;
const show = id => { if (id === on) return; on = id; for (const e of document.querySelectorAll('[data-u]')) e.classList.toggle('on', e.dataset.u === id); said.textContent = id ? items.find(li => li.dataset.u === id).dataset.say : hint; };
document.querySelector('[data-sort]').addEventListener('change', e => { const k = +e.target.value, was = new Map(items.map(li => [li, li.getBoundingClientRect().top]));
  items.sort((a, b) => facts.get(a)[k][0] - facts.get(b)[k][0]); rows.append(...items); for (const li of items) li.querySelector('.v').textContent = facts.get(li)[k][1];
  if (!calm) for (const li of items) { const d = was.get(li) - li.getBoundingClientRect().top; if (d) li.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22,.9,.24,1)' }); } });
// Every city keeps its name if there is room for it: right, left, above or below its dot. A name that would sit on another waits until you point at it.
const map = document.querySelector('.map'), dots = [...map.querySelectorAll('.dot')], rank = d => d.classList.contains('home') ? 0 : d.classList.contains('ref') ? 2 : 1; for (const d of dots) d.dataset.s = 'rltb'.split('').find(k => d.classList.contains(k));
const place = () => { const m = map.getBoundingClientRect(); if (!m.width) return;
  const D = dots.map(d => { const r = d.getBoundingClientRect(), { width: w, height: h } = d.firstElementChild.getBoundingClientRect(), x = r.left, y = r.top, at = { r: [x + 9, y - h / 2], l: [x - 9 - w, y - h / 2], t: [x - w / 2, y - 8 - h], b: [x - w / 2, y + 8] };
    return { d, rank: rank(d), dot: [x - 5, y - 5, x + 5, y + 5], ways: [d.dataset.s, ...'rltb'.replace(d.dataset.s, '')].map(k => ({ k, q: [at[k][0], at[k][1] + 1, at[k][0] + w, at[k][1] + h - 1] })).filter(({ q }) => q[0] > m.left - 6 && q[2] < m.right + 6) }; });
  const meet = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; for (const o of D) o.ways = o.ways.filter(({ q }) => !D.some(e => e !== o && meet(q, e.dot)));
  let best = null, r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;                         // a few different orders, and the one that leaves room for the most names
  for (let n = 0; n < 60 && (!best || best.size < D.length); n++) { const got = new Map(); for (const o of [...D].sort((a, b) => a.rank - b.rank || (n ? rnd() - .5 : a.ways.length - b.ways.length))) { const w = o.ways.find(({ q }) => ![...got.values()].some(g => meet(q, g.q))); if (w) got.set(o.d, w); } if (!best || got.size > best.size) best = got; }
  for (const d of dots) { const w = best.get(d); d.classList.remove('r', 'l', 't', 'b'); d.classList.add(w ? w.k : d.dataset.s); d.classList.toggle('mute', !w); } };
place(); document.fonts?.ready.then(place); addEventListener('resize', place);
const from = e => e.target.closest('[data-u]')?.dataset.u;
for (const box of [rows, map]) { box.addEventListener('pointerover', e => { const u = from(e); if (u) show(u); }); box.addEventListener('pointerleave', () => show(null)); box.addEventListener('focusin', e => { const u = from(e); if (u) show(u); }); box.addEventListener('focusout', () => show(null)); }
