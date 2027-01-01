// The helper that lives on the visitor's phone (a "service worker"). It stands between our pages and the internet:
//   internet there   ->  every page comes fresh from our server, and a copy stays on the phone
//   no internet      ->  the copy comes, and the page says how old it is
// Pages always come fresh, so a new version of the website reaches everyone by itself.
// scripts/make-service-worker.mjs writes the list of our files in here at every build. The result is /sw.js
const files = /*FILES*/ [];

const day = 86_400_000;
const keepDays = 30; // an older copy is thrown away
const slow = 8000; // after 8 seconds without an answer the copy is better than an empty screen
const most = { pages: 40, photos: 150 }; // so we never fill up a phone

// The boxes on the phone. "mine" = the shops with a heart: they are not pushed out by others.
const boxes = ['files', 'pages', 'photos', 'mine'];
const always = ['/', '/saved', '/me', '/offline']; // kept from the first visit on

// ONLY these pages may stay on a phone. Everything else (admin, "Add more", rating links, the founder form, /api) never does.
const allowed = ['/', '/explore', '/saved', '/me', '/member', '/app', '/friday', '/bazaar', '/list', '/about', '/privacy', '/terms', '/offline'];
const shop = /^\/b\/([a-z0-9-]{1,120})$/;
const nameOf = (url) => new URL(url, location.origin).pathname.replace(/(.)\/$/, '$1'); // without "?…" and without "/" at the end
const mayKeep = (page) => allowed.includes(page) || shop.test(page);

// ---------- Putting things into a box and taking them out ----------
async function put(box, name, answer) {
  const headers = new Headers(answer.headers);
  headers.set('X-Kept-On', Date.now());
  const all = await answer.arrayBuffer(); // first everything. If it breaks off here, the old copy is still there
  const cache = await caches.open(box);
  await cache.put(name, new Response(all, { headers }));
  if (most[box]) await makeRoom(cache, most[box]);
}
/** Too many copies? Then the oldest ones go. */
async function makeRoom(cache, limit) {
  const names = await cache.keys();
  if (names.length <= limit) return;
  const dated = await Promise.all(names.map(async (name) => ({ name, at: keptOn((await cache.match(name)) ?? new Response()) })));
  dated.sort((a, b) => a.at - b.at);
  for (const { name } of dated.slice(0, names.length - limit)) if (!always.includes(nameOf(name.url))) await cache.delete(name);
}
const keptOn = (answer) => Number(answer.headers.get('X-Kept-On'));
const isFresh = (answer) => !!answer && Date.now() - keptOn(answer) < keepDays * day;

/** The newest copy of a page or a label. Empty = there is none, or it is too old. */
async function find(name) {
  const copies = await Promise.all(['mine', 'pages'].map(async (box) => (await caches.open(box)).match(name)));
  return copies.filter(isFresh).sort((a, b) => keptOn(b) - keptOn(a))[0];
}
async function putPage(page, answer) {
  const isMine = shop.test(page) && (await (await caches.open('mine')).match(labelName(page.slice(3))));
  await put(isMine ? 'mine' : 'pages', page, answer);
}
const isGood = (answer) => answer.status === 200 && answer.type === 'basic' && !answer.redirected;

/** Loads a page only to keep it. Gives back its text. */
async function keep(page) {
  const answer = await fetch(page);
  if (!isGood(answer)) return '';
  const text = await answer.clone().text();
  await putPage(page, answer);
  return text;
}

// ---------- The shops with a heart ----------
const labelName = (slug) => `/saved/labels/${slug}`;
/** Our server sends many labels at once. We keep each one alone, so any list can be made from them later. */
async function putLabels(text, asked) {
  const mine = await caches.open('mine');
  const got = new Map(text.split(/(?=<div class="shop")/).map((label) => [label.match(/data-save="([a-z0-9-]+)"/)?.[1], label]));
  for (const slug of asked) {
    if (got.has(slug)) await put('mine', labelName(slug), new Response(got.get(slug)));
    else await forget(slug); // it is not on the website any more
  }
  // A heart from before, or a shop we could not keep at that time: a few of them each time
  let more = 4;
  for (const slug of got.keys()) if (slug && more && !(await mine.match(`/b/${slug}`))) { more--; await keepShop(slug); }
}
async function keepShop(slug) {
  const text = await keep(`/b/${slug}`);
  if (!text) return;
  const photos = [...new Set([...text.matchAll(/<img src="(\/photo\/[^"]+)"/g)].map((m) => m[1]).filter((photo) => photo.startsWith(`/photo/${slug}/`)))];
  photos.push(...photos.filter((photo) => photo.endsWith('-big')).slice(0, 1).map((photo) => photo.replace(/big$/, 'small'))); // for its label
  for (const photo of photos.slice(0, 7)) {
    const answer = await fetch(photo).catch(() => null);
    if (answer && isGood(answer)) await put('mine', photo, answer);
  }
}
async function forget(slug) {
  for (const box of ['mine', 'pages']) {
    const cache = await caches.open(box);
    for (const { url } of await cache.keys()) if ([`/b/${slug}`, labelName(slug)].includes(nameOf(url)) || nameOf(url).startsWith(`/photo/${slug}/`)) await cache.delete(url);
  }
}

// ---------- Answers ----------
const nothing = () => new Response('', { status: 503 });

/** Every page has an empty line for this ( Layout.astro ). Here we fill it, so an old price never stands there without a word. */
async function withDate(copy, why) {
  const when = new Date(keptOn(copy)).toLocaleString('en-IN', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  const text = (await copy.text()).replace(/(<p class="offline"[^>]*?) hidden>[^<]*<\/p>/, `$1 data-copy><b>${why}</b> This page is from ${when}. Prices may be different today.</p>`);
  return new Response(text, { headers: copy.headers });
}
async function offlinePage() {
  const page = await (await caches.open('pages')).match('/offline');
  return page ? new Response(page.body, { headers: page.headers }) : Response.error();
}

async function openPage(event, page) {
  const copy = mayKeep(page) ? await find(page) : undefined;
  const fresh = fetch(event.request);
  // Too slow, and there is a copy: show the copy. The fresh page still goes into the box when it comes.
  const late = copy && new Promise((done) => setTimeout(done, slow, 'late'));
  event.waitUntil(fresh.then(async (answer) => {
    if (!mayKeep(page)) return;
    if (isGood(answer)) await putPage(page, answer.clone());
    else if (answer.status === 404 && shop.test(page)) await forget(page.slice(3)); // removed: its copy goes too
  }).catch(() => {}));
  try {
    const first = await (late ? Promise.race([fresh, late]) : fresh);
    return first === 'late' ? withDate(copy, 'Your internet is very slow.') : first;
  } catch {
    return copy ? withDate(copy, 'You are offline.') : offlinePage();
  }
}

async function openLabels(event) {
  const asked = (new URL(event.request.url).searchParams.get('shops') ?? '').split(',').filter((slug) => shop.test(`/b/${slug}`));
  try {
    const answer = await fetch(event.request);
    if (answer.ok) event.waitUntil(answer.clone().text().then((text) => putLabels(text, asked)));
    if (answer.ok || answer.status < 500) return answer;
  } catch { /* no internet */ }
  const copies = (await Promise.all(asked.map((slug) => find(labelName(slug))))).filter(Boolean);
  if (!copies.length) return nothing();
  const oldest = Math.min(...copies.map(keptOn));
  return new Response((await Promise.all(copies.map((copy) => copy.text()))).join(''), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Kept-On': oldest } });
}

/** Photos: the phone's normal memory first, then our box. */
async function openPhoto(event, name) {
  try {
    const answer = await fetch(event.request);
    if (isGood(answer)) {
      const copy = answer.clone();
      event.waitUntil(caches.match(name).then((has) => (has ? copy.body?.cancel() : put('photos', name, copy))));
    }
    return answer;
  } catch {
    return (await caches.match(name)) ?? Response.error();
  }
}
/** Scripts and fonts. A changed script always gets a new name, so the copy is never wrong. */
async function openFile(event, name) {
  const cache = await caches.open('files');
  const copy = await cache.match(name);
  if (copy) return copy;
  const answer = await fetch(event.request);
  if (isGood(answer)) event.waitUntil(put('files', name, answer.clone()));
  return answer;
}

addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  const name = nameOf(request.url);
  if (/^\/(admin|api|test|cdn-cgi)(\/|$)/.test(name)) return; // we do not even look at these
  if (request.mode === 'navigate') { if (!/\.\w+$/.test(name)) event.respondWith(openPage(event, name)); }
  else if (name === '/saved/labels') event.respondWith(openLabels(event));
  else if (/^\/(photo|photos|icons)\//.test(name)) event.respondWith(openPhoto(event, name));
  else if (/^\/(_astro|fonts)\//.test(name)) event.respondWith(openFile(event, name));
});

// ---------- The first time, and after every new version ----------
addEventListener('install', (event) => {
  skipWaiting(); // the new helper starts at once
  event.waitUntil((async () => {
    const cache = await caches.open('files');
    await Promise.all(files.map(async (name) => {
      if (await cache.match(name)) return; // not changed since the last version
      const answer = await fetch(name);
      if (!isGood(answer)) throw new Error(`${name} is missing`);
      await put('files', name, answer);
    }));
    await Promise.all(always.map((page) => keep(page).catch(() => ''))); // these must fit to the new version
    if (!(await (await caches.open('pages')).match('/offline'))) throw new Error('No internet. The browser tries again at the next visit.');
  })());
});
addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await clients.claim();
    for (const name of await caches.keys()) if (!boxes.includes(name)) await caches.delete(name);
    for (const box of ['pages', 'mine', 'photos']) {
      const cache = await caches.open(box);
      for (const request of await cache.keys()) if (!isFresh(await cache.match(request)) && !(box === 'pages' && nameOf(request.url) === '/offline')) await cache.delete(request);
    }
    // A script of an old version: a kept page can still need it. So it leaves only after all pages of that version are gone.
    const cache = await caches.open('files');
    for (const request of await cache.keys()) {
      const name = nameOf(request.url);
      if (files.includes(name)) continue;
      const copy = await cache.match(request);
      const left = Number(copy.headers.get('X-Left-On'));
      if (left && Date.now() - left > (keepDays + 5) * day) await cache.delete(request);
      else if (!left) {
        const headers = new Headers(copy.headers);
        headers.set('X-Left-On', Date.now());
        await cache.put(request, new Response(copy.body, { headers }));
      }
    }
  })());
});

// A page tells us: a heart was tapped, or "keep me" (the very first page was there before this helper).
addEventListener('message', (event) => {
  const { heart, on, page, photos } = event.data ?? {};
  if (typeof heart === 'string' && shop.test(`/b/${heart}`))
    event.waitUntil(on ? fetch(`/saved/labels?shops=${heart}`).then(async (answer) => answer.ok && putLabels(await answer.text(), [heart])).catch(() => {}) : forget(heart));
  if (typeof page !== 'string' || !mayKeep(nameOf(page))) return;
  if (!always.includes(nameOf(page))) event.waitUntil(keep(nameOf(page)).catch(() => {}));
  // Its photos are in the normal memory of the phone already, so this costs no internet
  for (const photo of (Array.isArray(photos) ? photos : []).filter((name) => /^\/photos?\/[\w./-]+$/.test(name)).slice(0, 20))
    event.waitUntil(fetch(photo).then((answer) => isGood(answer) && put('photos', photo, answer)).catch(() => {}));
});

// ---------- Notifications ----------
// Google, Apple or Mozilla woke this phone up. The message is unlocked already. An iPhone wants that we always show something.
addEventListener('push', (event) => {
  let news = {};
  try { news = event.data.json(); } catch { /* it came broken */ }
  event.waitUntil(registration.showNotification(news.title || 'Halalpreneur', {
    body: news.body || 'Something new is waiting for you.',
    icon: '/icons/192.png', badge: '/icons/badge.png', tag: `news-${news.id ?? 0}`, data: { url: news.url || '/' },
    actions: [{ action: 'open', title: 'Look' }, { action: 'stop', title: 'Stop these' }], // an iPhone has no buttons here
  }));
});
addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(event.action === 'stop' ? stopNews() : openNews(event.notification.data?.url));
});
async function openNews(url) {
  const page = new URL(url ?? '/', location.origin);
  if (page.origin !== location.origin) return;
  const [open] = await clients.matchAll({ type: 'window' });
  if (!open) return clients.openWindow(page.href);
  await open.focus().catch(() => {});
  return open.navigate(page.href).catch(() => clients.openWindow(page.href));
}
const tellNews = (more) => fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(more) });
async function stopNews() {
  const now = await registration.pushManager.getSubscription();
  if (!now) return;
  await now.unsubscribe(); // from here on nothing arrives, also when our server does not hear us now
  await tellNews({ action: 'off', address: now.endpoint }).catch(() => {});
}
// The browser gave this phone a new address. City and wishes stay as they are.
addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    const { key } = await (await fetch('/api/push')).json();
    const old = event.oldSubscription?.endpoint;
    if (!key || !old) return;
    const now = event.newSubscription ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
    const { endpoint, keys } = now.toJSON();
    await tellNews({ action: 'moved', old, address: endpoint, ...keys, key });
  })().catch(() => {}));
});
