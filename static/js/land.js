// Walk towards the buildings: every layer of the picture moves at its own depth, by scroll and a little by mouse.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = x => Math.min(1, Math.max(0, x));
for (const box of document.querySelectorAll('[data-land]')) {
  const go = () => box.classList.add('ready'), imgs = [...box.querySelectorAll('img')]; Promise.all(imgs.map(i => i.decode().catch(() => 0))).then(go); setTimeout(go, 2600);
  if (calm) continue; const L = [...box.querySelectorAll('[data-d]')].map(e => ({ e, d: +e.dataset.d, s: +e.dataset.s, y: +e.dataset.y || 0 }));
  let p = 0, x = 0, y = 0, tp = 0, tx = 0, ty = 0, raf = 0;
  const step = () => { p += (tp - p) * .18; x += (tx - x) * .07; y += (ty - y) * .07; const still = Math.abs(tp - p) < .0005 && Math.abs(tx - x) + Math.abs(ty - y) < .002; if (still) { p = tp; x = tx; y = ty; }
    for (const l of L) l.e.style.transform = `translate3d(${(-x * l.d).toFixed(2)}px,${(-y * l.d * .55 + p * l.y * innerHeight / 100).toFixed(2)}px,0) scale(${(1 + p * l.s).toFixed(4)})`; raf = still ? 0 : requestAnimationFrame(step); };
  const wake = () => { if (!raf) raf = requestAnimationFrame(step); };
  const read = () => { const r = box.getBoundingClientRect(); if (r.bottom < 0) return; tp = clamp(-r.top / (r.height - innerHeight)); wake(); }; addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); read();
  if (matchMedia('(hover:hover)').matches) box.addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; wake(); });
}
