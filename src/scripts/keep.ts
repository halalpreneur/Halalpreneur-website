// Starts the helper that keeps pages on this phone ( src/app/service-worker.js ), and keeps an open page fresh.
const helper = navigator.serviceWorker as ServiceWorkerContainer | undefined; // old browsers have none
const tell = (message: object) => void helper?.ready.then((it) => it.active?.postMessage(message)).catch(() => {});

function start() {
  const first = !helper!.controller; // this page came before the helper, so it has no copy of it yet
  helper!.register('/sw.js').then((it) => {
    it.update().catch(() => {}); // is there a new version of our website? Browsers alone can wait with this question
    if (first) tell({ page: location.pathname, photos: [...document.images].map((photo) => new URL(photo.currentSrc || location.href).pathname) });
  }, () => {}); // blocked by the browser: the website works without it
}
if (helper) document.readyState === 'complete' ? start() : addEventListener('load', start); // the page itself comes first

addEventListener('saved', (event) => {
  const { slug, on } = (event as CustomEvent<{ slug: string; on: boolean }>).detail;
  tell({ heart: slug, on });
});

// ---------- The line "You are offline" ----------
const line = document.getElementById('offline');
const isCopy = !!line && 'copy' in line.dataset; // our helper wrote the date in it, so this page is an old copy
const isBusy = () => // never throw away what somebody is typing
  !!document.querySelector('dialog[open], form.long') || [...document.querySelectorAll<HTMLInputElement>('main input:not([type=radio],[type=checkbox],[type=hidden]), main textarea')].some((field) => !field.closest('#find') && field.value !== field.defaultValue && field.id !== 'my-city');
const fresh = () => { if (navigator.onLine && !isBusy()) location.reload(); };
let leaving = false; // somebody tapped a link already: then a reload would stop it
function whenBack() {
  addEventListener('beforeunload', () => (leaving = true), { once: true });
  // One moment later, because on the road the internet often comes and goes
  setTimeout(() => { if (!leaving) fresh(); }, 1500);
}

if (line && !isCopy) {
  const show = () => {
    line.hidden = navigator.onLine;
    line.textContent = navigator.onLine ? '' : 'You are offline. Prices may be different today.';
  };
  addEventListener('offline', show);
  addEventListener('online', show);
  if (!navigator.onLine) show();
}
if (isCopy || document.getElementById('offline-page')) addEventListener('online', whenBack);

// An app can sleep in the phone for days. When somebody comes back after half an hour, the page comes new:
// with today's prices and the newest version of our website.
let left = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') left = Date.now();
  else if (left && Date.now() - left > 30 * 60_000) fresh();
});
