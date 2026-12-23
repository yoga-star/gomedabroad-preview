// Visitor counts carried over from the old site: Google Analytics and the Meta Pixel.
// Runs only on medabroad.in, after the page has settled, and not when the browser asks sites not to track.
(d => {
  if (!d || !/(^|\.)medabroad\.in$/.test(location.hostname) || navigator.globalPrivacyControl) return;
  const load = src => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); };
  const go = () => {
    window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', d.ga); load('https://www.googletagmanager.com/gtag/js?id=' + d.ga);
    const f = window.fbq = window._fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); }; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = []; f('init', d.px); f('track', 'PageView'); load('https://connect.facebook.net/en_US/fbevents.js');
  };
  const soon = () => (window.requestIdleCallback || (f => setTimeout(f, 1200)))(go, { timeout: 4000 });
  document.readyState === 'complete' ? soon() : addEventListener('load', soon, { once: true });
})(document.currentScript && document.currentScript.dataset);
