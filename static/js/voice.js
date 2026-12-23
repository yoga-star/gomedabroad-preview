// The students speak in turn: arrows, a swipe, or the arrow keys on the buttons.
const box = document.querySelector('[data-voice]'), all = [...box.querySelectorAll('blockquote')]; let at = 0, x0 = null;
const say = d => { all[at].classList.remove('on'); at = (at + d + all.length) % all.length; all[at].classList.add('on'); };
box.querySelector('.prev').addEventListener('click', () => say(-1)); box.querySelector('.next').addEventListener('click', () => say(1));
box.addEventListener('touchstart', e => x0 = [e.touches[0].clientX, e.touches[0].clientY], { passive: true });
box.addEventListener('touchend', e => { if (!x0) return; const t = e.changedTouches[0], dx = t.clientX - x0[0], dy = t.clientY - x0[1]; x0 = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) say(dx < 0 ? 1 : -1); }, { passive: true });
