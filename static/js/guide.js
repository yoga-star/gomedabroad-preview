// The contents list: folded on phones, and it follows the reader everywhere else.
const toc = document.querySelector('.toc'), small = matchMedia('(max-width:960px)');
if (toc) {
  const links = [...toc.querySelectorAll('a')], heads = links.map(a => document.getElementById(a.hash.slice(1)));
  const fold = () => { toc.open = !small.matches; }; fold(); small.addEventListener('change', fold);
  toc.addEventListener('click', e => { if (e.target.closest('a') && small.matches) toc.open = false; });
  let was, wait; const mark = () => { wait = 0; let i = heads.findLastIndex ? heads.findLastIndex(h => h && h.getBoundingClientRect().top < innerHeight * .34) : -1; if (scrollY + innerHeight > document.querySelector('.g-body').getBoundingClientRect().bottom + scrollY - 40) i = links.length - 1; const a = links[Math.max(0, i)]; if (a !== was) { was && (was.classList.remove('on'), was.removeAttribute('aria-current')); a.classList.add('on'); a.setAttribute('aria-current', 'true'); was = a; } };
  addEventListener('scroll', () => { wait = wait || requestAnimationFrame(mark); }, { passive: true }); mark();
}
