// The window beside the list: it opens on the guide under the pointer, or on the row in the middle of the screen while you scroll.
const lib = document.querySelector('[data-lib]'), wide = matchMedia('(min-width:961px)');
if (lib) {
  const rows = [...lib.querySelectorAll('a[data-g]')], pics = new Map([...lib.querySelectorAll('[data-w]')].map(i => [i.dataset.w, i])); let now, over = false, wait = 0;
  const load = i => { if (i.dataset.src) { i.src = i.dataset.src; delete i.dataset.src; } return i.decode ? i.decode().catch(() => {}) : Promise.resolve(); };
  const show = async a => { if (!a || a === now || !wide.matches) return; now && now.classList.remove('on'); now = a; a.classList.add('on'); const i = pics.get(a.dataset.g); await load(i); if (now !== a || i.classList.contains('on')) return; for (const p of pics.values()) { p.classList.toggle('was', p.classList.contains('on')); p.classList.remove('on'); } i.classList.remove('was'); i.getBoundingClientRect(); i.classList.add('on'); };
  const near = () => { wait = 0; if (over) return; const y = innerHeight * .46; let best, d = 1e9; for (const a of rows) { const r = a.getBoundingClientRect(), q = Math.abs((r.top + r.bottom) / 2 - y); if (q < d) { d = q; best = a; } } show(best); };
  for (const a of rows) { a.addEventListener('pointerenter', () => { over = true; show(a); }); a.addEventListener('focus', () => show(a)); }
  lib.querySelector('.lib-l').addEventListener('pointerleave', () => { over = false; });
  addEventListener('scroll', () => { wait = wait || requestAnimationFrame(near); }, { passive: true }); near();
  addEventListener('load', async () => { if (wide.matches) for (const i of pics.values()) await load(i); });
}
