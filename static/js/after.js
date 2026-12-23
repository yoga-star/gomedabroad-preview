// The information part: the five countries open like a fan, and the red pencil draws when it comes into view.
const fan = document.querySelector('[data-fan]'), items = [...fan.children], wide = matchMedia('(min-width:901px)');
const open = (li, on = true) => { for (const x of items) { const y = x === li && on; x.classList.toggle('on', y); x.querySelector('h3 button').setAttribute('aria-expanded', y); } };
let wait = 0;
for (const li of items) {
  li.querySelector('h3 button').addEventListener('click', () => open(li, wide.matches || !li.classList.contains('on')));
  li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && wide.matches && !li.classList.contains('on')) { clearTimeout(wait); wait = setTimeout(() => open(li), 130); } });
  li.addEventListener('pointerleave', () => clearTimeout(wait));
}
wide.addEventListener('change', () => { if (wide.matches && !fan.querySelector('.on')) open(items[0]); });
const io = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -22% 0px' });
document.querySelectorAll('[data-draw]').forEach(x => io.observe(x));
