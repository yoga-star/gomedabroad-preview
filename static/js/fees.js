// Add up the whole cost while the sliders move.
const D = JSON.parse(document.getElementById('fee-data').textContent), form = document.querySelector('[data-calc]'), $ = id => document.getElementById(id), rows = new Map([...document.querySelectorAll('[data-parts] li')].map(li => [li.dataset.k, li]));
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN'), total = document.querySelector('[data-total]'), line = document.querySelector('[data-line]'), send = document.querySelector('[data-send]'), wa = send.href.split('?')[0], say = (id, t) => document.querySelector(`output[for=${id}]`).textContent = t;
const q = new URLSearchParams(location.search).get('u'); if (D.u[q]) $('u').value = q;
let shown = null, raf = 0;
const count = to => { cancelAnimationFrame(raf); const from = shown ?? to, t0 = performance.now(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const f = t => { const k = calm ? 1 : Math.min(1, (t - t0) / 320), e = 1 - (1 - k) ** 3; shown = from + (to - from) * e; total.textContent = `₹${(shown / 1e5).toFixed(1)} lakh`; if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
const add = () => { const u = D.u[$('u').value], rub = +$('rub').value, usd = +$('usd').value, food = +$('food').value, trips = +$('trips').value;
  document.querySelector('[data-for=rub]').hidden = u.c !== 'RUB'; $('trips').max = u.y * 2; say('rub', '₹' + rub.toFixed(2)); say('usd', '₹' + usd); say('food', inr(food)); say('trips', `${trips} ${trips === 1 ? 'trip' : 'trips'}`);
  const v = { uni: u.s * (u.c === 'RUB' ? rub : usd), food: food * 12 * u.y, fly: trips * D.fare, visa: D.visa * u.y, set: D.set, adm: D.adm * usd, fmge: $('coach').checked ? D.coach : 0 }, most = Math.max(...Object.values(v)), sum = Object.values(v).reduce((a, b) => a + b, 0);
  for (const [k, n] of Object.entries(v)) { const li = rows.get(k); li.querySelector('.v').textContent = inr(n); li.querySelector('i').style.scale = `${n / most} 1`; li.classList.toggle('nil', !n); }
  for (const r of form.querySelectorAll('input[type=range]')) r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%');
  const y = u.y === 6 ? 'six' : 'seven'; line.textContent = `For ${y} years at ${u.n}, with food, flights and everything else on this list.`; count(sum);
  send.href = `${wa}?text=${encodeURIComponent(`Hi GoMedAbroad, I worked out about ₹${(sum / 1e5).toFixed(1)} lakh for ${y} years at ${u.n}. Can a doctor check this with me?`)}`; };
form.addEventListener('input', add); add();
