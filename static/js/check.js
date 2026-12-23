// The offer check: reads the six answers, says what they mean, and writes them into the WhatsApp message.
const box = document.querySelector('[data-check]'), out = box.querySelector('[data-verdict]'), wrap = out.parentElement, send = box.querySelector('[data-send]'), sets = [...box.querySelectorAll('fieldset')], n = sets.length, base = send.href.split('?')[0];
const word = k => ['No', 'A', 'Two', 'Three', 'Four', 'Five', 'Six'][k];
const read = () => {
  const a = sets.map(f => f.querySelector('input:checked')?.value || ''); sets.forEach((f, i) => { f.classList.toggle('is-no', a[i] === 'no'); f.classList.toggle('is-ask', a[i] === 'ask'); });
  const done = a.filter(Boolean).length, no = a.filter(x => x === 'no').length, ask = a.filter(x => x === 'ask').length, rules = sets.filter((f, i) => a[i] === 'no' && 'rule' in f.dataset).length; let t;
  if (!done) t = 'Nothing answered yet.';
  else if (a[0] === 'no') t = 'NEET comes first. Do not pay for this seat yet.';
  else if (rules) t = rules > 1 ? word(rules) + ' answers break NMC rules. Do not pay yet.' : 'This breaks an NMC rule. Do not pay yet.';
  else if (no) t = 'Get every year’s fees in writing before you pay.';
  else if (done < n) t = `${done} of ${n} answered. ${ask ? 'Ask before you pay.' : 'Nothing wrong so far.'}`;
  else if (ask) t = ask > 1 ? `Ask the university about ${word(ask).toLowerCase()} things, in writing.` : 'Ask the university about that last point, in writing.';
  else t = 'All six fit. Now compare the fees.';
  out.textContent = t; wrap.classList.toggle('bad', !!no);
  send.href = base + '?text=' + encodeURIComponent('Hi GoMedAbroad, I checked an offer for MBBS abroad on your site.\n\n' + sets.map((f, i) => `${f.dataset.s}: ${{ yes: 'Yes', no: 'No', ask: 'Not sure' }[a[i]] || 'Not answered'}`).join('\n') + '\n\nCan a doctor look at it with me?');
};
box.addEventListener('change', read); read();
