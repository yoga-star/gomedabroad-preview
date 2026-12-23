// "Copy this e-mail"
for (const b of document.querySelectorAll('[data-copy]')) { const t = b.firstElementChild, was = t.textContent; let h;
  b.addEventListener('click', async () => { const box = document.querySelector(b.dataset.copy); try { await navigator.clipboard.writeText(box.textContent); t.textContent = 'Copied'; } catch (e) { getSelection().selectAllChildren(box); t.textContent = 'Selected. Now copy it.'; } clearTimeout(h); h = setTimeout(() => t.textContent = was, 2400); }); }
