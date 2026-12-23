// The form only writes a WhatsApp message. Nothing is stored or sent from here.
const f = document.querySelector('[data-write]');
f.addEventListener('submit', e => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)), t = `Hi GoMedAbroad, I am ${v.name.trim()}, ${v.who.toLowerCase()}.\nNEET: ${v.neet}\nThinking about: ${v.land}\n\n${v.ask.trim()}`; open(`https://wa.me/${f.dataset.wa}?text=${encodeURIComponent(t)}`, '_blank', 'noopener'); });
