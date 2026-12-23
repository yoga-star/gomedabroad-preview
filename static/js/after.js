// The five countries open like a fan.
const fan = document.querySelector('[data-fan]'), items = [...fan.children], wide = matchMedia('(min-width:901px)'); let wait = 0;
const name = li => li.querySelector('h3 button'), open = li => { for (const x of items) { const y = x === li; x.classList.toggle('on', y); name(x).setAttribute('aria-expanded', y); } };
for (const li of items) {
  name(li).addEventListener('click', () => wide.matches && open(li));
  li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && wide.matches && !li.classList.contains('on')) { clearTimeout(wait); wait = setTimeout(() => open(li), 130); } });
  li.addEventListener('pointerleave', () => clearTimeout(wait));
}
const plain = () => { for (const li of items) if (wide.matches) { name(li).setAttribute('aria-expanded', li.classList.contains('on')); name(li).tabIndex = 0; } else { name(li).removeAttribute('aria-expanded'); name(li).tabIndex = -1; } }; // on a phone every country is already open
wide.addEventListener('change', plain); plain();
