// The hanging bar: on a phone it grows downwards to show the links.
const bar = document.querySelector('[data-bar]'), b = bar.querySelector('.bar-b'), label = b.firstElementChild;
const set = on => { bar.classList.toggle('open', on); b.setAttribute('aria-expanded', on); label.textContent = on ? 'Close' : 'Menu'; };
b.addEventListener('click', () => set(!bar.classList.contains('open')));
addEventListener('keydown', e => { if (e.key === 'Escape' && bar.classList.contains('open')) { set(false); b.focus(); } });
document.addEventListener('pointerdown', e => { if (!bar.contains(e.target)) set(false); });
bar.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
matchMedia('(min-width:961px)').addEventListener('change', () => set(false));
