// Packs the finished website into ONE file: preview/halalpreneur.html
// Claude publishes that file as the private preview link, so MAS can open it on his phone.
// Run it with: npm run preview:file
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, extname, relative, resolve } from 'node:path';
import { rolldown } from 'rolldown'; // comes with Astro, joins scripts that use each other
import { readPages, words } from './preview-pages.mjs';

const built = '.cloudflare/output/v1/workers/default/assets'; // "npm run build" puts the website here
const read = (path) => readFileSync(join(built, path), 'utf8');

// A photo or font as text, so it can live inside the one file
const types = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const asText = (path) =>
  `data:${types[extname(path)]};base64,${readFileSync(path).toString('base64')}`;

const fonts = new Set();
const styles = []; // many pages share the same styles, so we keep each one once
const codes = []; // and the same scripts
const keepOnce = (text, list = styles) => (list.includes(text) ? list.indexOf(text) : list.push(text) - 1);

// In the preview an address like /explore?q=cake can't be in the address bar, so the page asks the preview instead.
const usePreviewAddress = (code) =>
  code.replaceAll('location.host}', '"example.com"}').replaceAll('location.search', 'preview.search').replaceAll('history.replaceState', 'preview.replaceState').replaceAll('location.assign', 'preview.go')
    .replaceAll('localStorage', 'preview.memory').replaceAll('navigator.serviceWorker', 'preview.helper').replaceAll('location.reload', 'preview.reload').replaceAll('navigator.share', 'preview.share').replaceAll('navigator.canShare', 'preview.canShare')
    .replaceAll('navigator.userAgent', 'preview.agent()').replaceAll('navigator.standalone', '(preview.kind === "iPhone app")').replace(/([`'"])(PushManager|Notification)\1\s*in window/g, 'true').replaceAll('Notification.permission', 'preview.notice.permission').replaceAll('Notification.requestPermission', 'preview.notice.ask');

// All scripts of one page become one script. So a file that two of them use runs only once, like on the real website.
const joined = new Map();
async function joinScripts(parts) {
  const key = parts.join('\n//next\n');
  if (!joined.has(key)) {
    const names = parts.map((_, i) => `\0part-${i}`);
    const bundle = await rolldown({
      input: 'all-parts',
      plugins: [{
        name: 'parts',
        resolveId: (id) => (id === 'all-parts' ? '\0all-parts' : names.includes(id) ? id : null),
        load: (id) => (id === '\0all-parts' ? names.map((name) => `import ${JSON.stringify(name)};`).join('\n') : names.includes(id) ? parts[names.indexOf(id)] : null),
      }],
      treeshake: false,
    });
    const { output } = await bundle.generate({ format: 'iife' });
    await bundle.close();
    joined.set(key, output[0].code);
  }
  return joined.get(key);
}

// "all" = the finished page (HTML) for each address
async function pack(all) {
  const pages = {};
  for (const [address, html] of Object.entries(all)) {

    // 1. The styles. The fonts are the same on all pages, so we keep them only once.
    let css = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g)].map((m) => read(m[1])).join('\n');
    css += [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    css = css.replace(/@font-face\s*{[^}]*}/g, (font) => {
      fonts.add(font.replace(/url\(["']?(\/fonts\/[^"')]+)["']?\)/, (_, path) => `url(${asText(join(built, path))})`));
      return '';
    });

    // 2. The scripts, in the order of the page
    const parts = [];
    for (const [, attrs, code] of html.matchAll(/<script type="module"([^>]*)>([\s\S]*?)<\/script>/g)) {
      const src = attrs.match(/src="([^"]+)"/);
      if (!src && /\bfrom\s*["']\.|\bimport\s*["'(]/.test(code)) throw new Error(`${address}: this script can't be packed yet`);
      parts.push(src ? `import ${JSON.stringify(resolve(built, src[1].slice(1)))};` : code);
    }
    const scripts = parts.length ? [keepOnce(usePreviewAddress(await joinScripts(parts)), codes)] : [];

    // 3. The page itself
    const [, look, inside] = html.match(/<body(?: class="([^"]*)")?[^>]*>([\s\S]*)<\/body>/);
    const body = inside.replace(/<script type="module"[\s\S]*?<\/script>/g, '');
    pages[address] = { title: html.match(/<title>(.*?)<\/title>/)[1], css: keepOnce(css), look, body, scripts };
  }
  return pages;
}

execSync('npm run build', { stdio: ['ignore', 'ignore', 'inherit'] });
const files = readdirSync(built, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => '/' + relative(built, join(f.parentPath, f.name)));

// Most pages need the server and the database, so we start the website and take the pages from there.
const finished = files.filter((f) => f.endsWith('.html')).map((f) => f.replace(/\.html$/, '')); // /404.html -> /404
const pages = await readPages(finished);
const sets = {};
for (const [name, all] of Object.entries(pages.sets)) sets[name] = await pack(all);
const admin = await pack(pages.admin);
const { contactsFile } = pages;

const photos = Object.fromEntries(files.filter((f) => f.startsWith('/photos/')).map((f) => [f, asText(join(built, f))]));
for (const name of readdirSync('test-data/photos').filter((name) => extname(name))) photos[`/photos/${name}`] = asText(join('test-data/photos', name));
photos['/icons/192.png'] = asText(join(built, 'icons/192.png'));
photos['/icons/names.svg'] = asText(join(built, 'icons/names.svg'));
const json = (data) => JSON.stringify(data).replaceAll('<', '\\u003c');

const result = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Halalpreneur preview</title>
<meta name="claude:search" content="Tap-through preview of the Halalpreneur website, a directory of Muslim businesses drawn like old matchbox labels in green, clay, yellow, violet and pink. Use it like a phone app: search, save shops with a heart, open shop pages, see a member card, fill the founder form, and open the pretend admin page. The bar on top switches between 0, 1, 5 and 11 shops. All businesses are made up and nothing is sent.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${[...fonts].join('\n')}</style><style id="page-css"></style>
<style>#switch{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:6px 16px;background:#4A0D1A;color:#FFF3DC;font:600 14px/1.3 Anek,sans-serif}
#switch button{min-width:44px;min-height:44px;border:1px solid #FFF3DC;border-radius:6px;background:none;color:inherit;font:inherit;cursor:pointer}
#switch button[aria-pressed=true]{background:#FFC72E;border-color:#FFC72E;color:#4A0D1A}
#say{flex-basis:100%;margin:0}
#photo-big{width:min(900px,94vw)}#photo-big img{width:100%;border-radius:6px}</style></head>
<body><div id="switch" role="group" aria-label="Only in this preview: how many businesses"><span>Businesses to show:</span>
<button data-set="0">0</button><button data-set="1">1</button><button data-set="5">5</button><button data-set="all">11</button><button data-set="off">No database</button><button data-bazaar>Bazaar</button><button data-founder>Founder page</button><button data-google>Google page</button><button data-customer>Customer’s request</button><button data-admin>Admin</button><button data-new>New visitor</button><button data-next-day>Next day</button><button data-flight aria-pressed="false">No internet</button><button data-phone>Phone: yours</button><p id="say" role="status" hidden></p></div>
<div id="page"></div><dialog id="pretend"><div class="in"><h3>Only a preview</h3><p style="white-space:pre-line"></p><form method="dialog"><button class="btn ink">Close</button></form></div></dialog><dialog id="photo-big"><img alt="The photo, big"></dialog>
<script type="application/json" id="data">${json({ sets, admin, styles, codes, photos, contactsFile })}</script>
<script>{
  const { sets, admin, styles, codes, photos, contactsFile } = JSON.parse(document.getElementById('data').textContent);
  const nameOf = (address) => address.slice(1).replaceAll('/', '-') || 'home';
  const holder = document.getElementById('page');
  let set = 'all';
  let current = '/';
  let flight = false; // pretends that there is no internet
  // The pages ask this for the part of the address after "?"
  window.preview = { search: '', replaceState: (a, b, url) => (preview.search = url.match(/[?].*/)?.[0] ?? '') };

  window.preview.reload = () => {}; // the preview is one file, there is nothing newer to load
  // Some browsers block the memory of a page inside another page. Then the preview remembers only until you close it.
  const remembered = new Map();
  window.preview.memory = {
    getItem: (key) => { try { return localStorage.getItem(key); } catch { return remembered.get(key) ?? null; } },
    setItem: (key, value) => { try { localStorage.setItem(key, value); } catch { remembered.set(key, value); } },
    removeItem: (key) => { try { localStorage.removeItem(key); } catch { remembered.delete(key); } },
  };
  function tell(text) {
    const box = document.getElementById('pretend');
    box.querySelector('p').textContent = text;
    box.showModal();
  }
  window.preview.share = async ({ text }) => tell('On the real website the share menu of your phone opens now, for example with Instagram, with this message: “' + text + '”');
  window.preview.canShare = () => true;

  // Which phone do we pretend to be? The page /news and /app look different on each one.
  const kinds = {
    yours: '', Android: 'Mozilla/5.0 (Linux; Android 16; K) Chrome/150 Mobile Safari/537.36',
    iPhone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) Version/26 Safari/604.1', 'iPhone app': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)',
    Instagram: 'Mozilla/5.0 (Linux; Android 16; K; wv) Chrome/150 Mobile Safari/537.36 Instagram 400',
  };
  window.preview.kind = 'yours';
  // The app of Claude is a small browser too, like Instagram. We leave that sign out, or you would always see "open your real browser"
  window.preview.agent = () => kinds[preview.kind] || navigator.userAgent.replace('; wv)', ')');

  // Notifications: nothing real happens here, a box says what your phone would do.
  const phoneShows = (title, words) => tell('This is what your phone would show now:\\n\\n' + title + '\\n' + words);
  let joined = null;
  window.preview.notice = {
    permission: 'default',
    ask: () => new Promise((done) => {
      tell('On the real website your phone itself asks now: “Allow notifications?”. Here we pretend that you tapped “Allow”.');
      document.getElementById('pretend').addEventListener('close', () => done((preview.notice.permission = 'granted')), { once: true });
    }),
  };
  const manager = {
    getSubscription: async () => joined,
    subscribe: async () => (joined = { endpoint: 'preview', toJSON: () => ({ endpoint: 'preview', keys: {} }), unsubscribe: async () => { joined = null; return true; } }),
  };
  const helper = { pushManager: manager, showNotification: async (title, { body }) => phoneShows(title, body) };
  if (preview.memory.getItem('news')) void manager.subscribe(); // turned on in an earlier visit
  window.preview.helper = { ready: Promise.resolve(helper), register: async () => { throw new Error('not in the preview'); }, getRegistration: async () => helper };

  // The viewer of this page asks MAS first, then it saves the file.
  async function save(filename, data) {
    const downloads = await window.claude?.use('downloads').catch(() => null);
    if (!downloads) return tell('Your browser can’t save files from this preview. For a picture: press and hold it, then save it. On the real website the button saves it.');
    try { await downloads.save({ filename, data }); } catch { /* MAS said no */ }
  }

  // There is no server in the preview. This pretends to be /api, so nothing is sent or saved.
  let sentNow = 0;
  const realFetch = window.fetch;
  window.fetch = async (url, options) => {
    if (String(url).startsWith('/admin/news/count')) {
      const asked = new URLSearchParams(String(url).split('?')[1]);
      const all = Math.round(148 / (asked.get('city') ? 5 : 1) / (asked.get('category') ? 2 : 1));
      return Response.json({ all, get: all - Math.round(all / 9), night: 0 });
    }
    if (url === '/admin/news/do') {
      if (options.body.get('action') === 'try') {
        const [title, words] = ['title', 'words'].map((name) => options.body.get(name).trim());
        if (!title || !words) return Response.json({ result: 'empty' });
        phoneShows(title, words);
        return Response.json({ result: 'sent' });
      }
      await new Promise((done) => setTimeout(done, 700));
      sentNow = Math.min(132, sentNow + 12);
      return Response.json({ status: sentNow < 132 ? 'sending' : 'done', sent: sentNow, waits: 0 });
    }
    if (url === '/api/ask') return Response.json(JSON.parse(options.body).do ? { ok: true } : { ok: true, go: '/ask/example' });
    if (url === '/api/answer') return Response.json({ ok: true });
    if (url === '/api/push') return Response.json({ ok: true });
    if (url === '/admin/do') throw new Error('The preview has no server, so it can’t save a photo.');
    if (url === '/api/support') {
      const { slug, on } = JSON.parse(options.body);
      const real = Number((sets.all['/b/' + slug]?.body.match(/([0-9,]+) (?:people|person) support/) ?? ['', '0'])[1].replace(',', ''));
      return Response.json({ count: real + (on ? 1 : 0) });
    }
    if (String(url).startsWith('/saved/labels')) { // the labels are on Explore already
      if (set === 'off') return new Response('', { status: 503 });
      const explore = document.createElement('template');
      explore.innerHTML = withPhotos(sets[set]['/explore'].body);
      const labels = String(url).split('=')[1].split(',').map((slug) => explore.content.querySelector('[data-save="' + slug + '"]')?.closest('.shop'));
      return new Response(labels.map((label) => { label?.classList.remove('star'); return label?.outerHTML ?? ''; }).join(''));
    }
    if (url === '/api/count' || url === '/api/interest' || url === '/api/order' || url === '/api/need' || url === '/api/suggest') return Response.json({ ok: true });
    if (url === '/api/member') {
      const { name, city } = JSON.parse(options.body);
      await new Promise((done) => setTimeout(done, 600));
      return Response.json({ number: 27, name: name.trim(), city: city.trim() });
    }
    if (url === '/api/tip-news') return Response.json({ live: [] });
    if (url === '/api/bazaar') {
      const left = JSON.parse(options.body).do === 'leave';
      return Response.json({ ok: true, go: left ? '/my/join' : '/my/example' });
    }
    if (url === '/api/my') {
      const what = JSON.parse(options.body).do;
      setTimeout(() => {
        if (what === 'pause' || what === 'delete') { go('/my/paused'); say(what === 'delete' ? 'Preview: on the real website the page now says that you asked to delete it, and MAS gets an email.' : 'Preview: the shop is paused now. Nothing is really saved.'); }
        else if (what === 'open') go('/my/example');
        else tell('On the real website your change is taken back now.');
      }, 300);
      return Response.json({ ok: true });
    }
    if (url === '/api/more') { await new Promise((done) => setTimeout(done, 900)); return Response.json({ ok: true, photosMissing: 0 }); }
    if (url === '/api/rate' || url === '/api/report' || url === '/api/intro') return Response.json({ ok: true });
    if (url !== '/api/list') return realFetch(url, options);
    if (options?.method !== 'POST') return Response.json({ turnstile: '' });
    await new Promise((done) => setTimeout(done, 900));
    const letters = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
    return Response.json({ ref: 'HP-' + Array.from({ length: 6 }, () => letters[Math.floor(Math.random() * letters.length)]).join(''), more: 'e'.repeat(24), photosMissing: 0 });
  };

  // ---------- Admin: only pretends. The pages are real, but nothing is checked or saved here. ----------
  let loggedIn = false;
  let find = ''; // what was typed in the search of admin
  let sayNext = ''; // a message for the page that opens next
  let toFounder = ''; // what was ticked and written for the founder
  const say = (text) => { const p = document.getElementById('say'); p.textContent = text; p.hidden = !text; };
  // /admin?show=needs a fix  ->  /admin/show/needs-a-fix
  function adminAddress(address, search) {
    if (address === '/admin/data') return '/admin/data/' + (new URLSearchParams(search).get('days') ?? 30);
    if (address !== '/admin') return address;
    const asked = new URLSearchParams(search);
    find = asked.get('q') ?? '';
    return '/admin/show/' + (find ? 'all' : asked.get('show') ?? 'new').replaceAll(' ', '-');
  }
  function adminSend(form, button) {
    const data = new FormData(form, button);
    const path = form.getAttribute('action');
    if (path === '/admin/login') { loggedIn = !data.get('out'); return go('/admin'); }
    if (path.endsWith('/edit')) { sayNext = 'Preview: your changes are not kept.'; return go(path.replace('/edit', '/saved')); }
    const action = data.get('when') ?? data.get('action'); // "Approve for Friday"
    if (path === '/admin/news/do') {
      if (!admin['/admin/news/' + action]) return say('Preview: this button works on the real website. Here it does nothing.');
      sentNow = 0;
      sayNext = 'Preview: nothing is really sent or opened. The numbers are made up.';
      return go('/admin/news/' + action);
    }
    const next = '/admin/' + data.get('ref') + '/' + action;
    if (!admin[next]) return say('Preview: this button works on the real website. Here it saves nothing.');
    const ticked = [...form.querySelectorAll('input[type=checkbox]:checked')].map((box) => box.nextElementSibling.textContent);
    const typed = (data.get('words') ?? '').trim();
    toFounder = action === 'fix' ? [...ticked, typed].filter(Boolean).map((point) => '- ' + point).join('\\n') : typed;
    if (action === 'fix' && !toFounder) return say('Please tick or write what needs a fix.');
    sayNext = 'Preview: the list does not change. On the real website it does.';
    go(next);
  }
  const asHtml = (text) => text.replace(/[&<>"]/g, (sign) => '&#' + sign.charCodeAt(0) + ';');
  // The message is in the page twice: in the box, and inside the WhatsApp link (written in link letters).
  const putIn = (text, empty, mine) => text.replaceAll('- ${words}', '${words}').replaceAll('-%20${words}', '${words}')
    .replaceAll(toFounder ? '${words}' : empty + '${words}', () => mine);
  const putWords = (body) => putIn(
    body.replace(/href="https:[/][/]wa.me[^"]*"/g, (link) => putIn(link, '%0A%0A', encodeURIComponent(toFounder))),
    '\\n\\n', asHtml(toFounder));

  const withPhotos = (body) => { for (const path in photos) body = body.replaceAll(path, photos[path]); return body; };
  function show(address) {
    say(sayNext);
    sayNext = '';
    const isAdmin = address.startsWith('/admin');
    if (isAdmin && !loggedIn) { address = '/admin/login'; say('Preview: write anything as the key, then tap Log in. The real one needs your secret key.'); }
    const page = (isAdmin ? admin[address] : sets[set][address]) ?? sets[set]['/404'];
    current = address;
    const body = withPhotos(isAdmin ? putWords(page.body) : page.body);
    document.body.className = page.look ?? '';
    document.title = page.title;
    document.getElementById('page-css').textContent = styles[page.css];
    for (const button of document.querySelectorAll('#switch [data-set]')) button.setAttribute('aria-pressed', button.dataset.set === set);
    holder.innerHTML = body;
    const line = flight && holder.querySelector('#offline');
    if (line) { // on a real phone our helper writes this
      line.hidden = false;
      line.dataset.copy = '';
      line.innerHTML = '<b>You are offline.</b> This page is from 30 December at 8:15 pm. Prices may be different today.';
    }
    for (const code of page.scripts) {
      const script = document.createElement('script');
      // "use strict" = the same rules as on the real website. Without it, two scripts can overwrite each other's names.
      script.textContent = '{(() => {"use strict";' + codes[code] + '\\n})()}'; // runs at once, before a fast tap on Back
      holder.append(script);
    }
    if (isAdmin && find) for (const item of holder.querySelectorAll('.inbox li')) item.hidden = !item.textContent.toLowerCase().includes(find.toLowerCase());
    document.querySelector('[data-admin]').textContent = isAdmin ? 'Website' : 'Admin';
    scrollTo(0, 0);
  }
  function go(url) {
    let [address, search] = url.split('#')[0].split('?');
    address = address.replace(/^[/]my[/]e{24}/, '/my/example'); // the link on the thank-you page
    if (address === '/admin' || address === '/admin/data') address = adminAddress(address, search);
    preview.search = search ? '?' + search : '';
    if (location.hash.slice(1) === nameOf(address)) show(address);
    else { goingTo = address; location.hash = nameOf(address); } // this calls showFromLink below
  }
  window.preview.go = go;
  let goingTo = '';
  function showFromLink(event) {
    const name = location.hash.slice(1);
    const address = [...Object.keys(sets.all), ...Object.keys(admin)].find((a) => nameOf(a) === name);
    if (goingTo !== address) preview.search = find = ''; // Back button or an opened link: no filters
    goingTo = '';
    if (address) show(address);
    else if (!event || !name) show('/');
  }
  addEventListener('hashchange', showFromLink);
  addEventListener('click', (event) => {
    const button = event.target.closest('#switch button');
    if (button?.hasAttribute('data-admin')) return go(current.startsWith('/admin') ? '/' : '/admin');
    if (button?.hasAttribute('data-google')) {
      sayNext = 'Preview: a page made for Google. It exists only when 3 live shops in the city fit. Here we pretend that 3 do.';
      return go('/find/example');
    }
    if (button?.hasAttribute('data-customer')) {
      sayNext = 'Preview: the private page of a customer who asked the ummah, with 2 answers.';
      return go('/ask/example');
    }
    if (button?.hasAttribute('data-bazaar')) { // the bazaar: open, before the opening and after Eid
      const states = [['/bazaar', 'open'], ['/bazaar/soon', 'before the opening day'], ['/bazaar/over', 'after Eid']];
      const [address, words] = states[(states.findIndex(([a]) => a === current) + 1) % states.length];
      sayNext = 'Preview: the bazaar ' + words + '. The dates and shops are made up. Tap “Bazaar” again for the next one.';
      return go(address);
    }
    if (button?.hasAttribute('data-founder')) { // the private page of one founder, in its states
      const states = [['/my/example', 'live, with numbers, in the bazaar'], ['/my/join', 'can join the bazaar with one tap'], ['/my/new', 'just sent'], ['/my/fix', 'needs a fix'], ['/my/paused', 'taking a break']];
      const [address, words] = states[(states.findIndex(([a]) => a === current) + 1) % states.length];
      sayNext = 'Preview: a founder’s private page (' + words + '). Tap “Founder page” again for the next state.';
      return go(address);
    }
    if (button?.hasAttribute('data-new')) { // forget this visitor, so the invite comes again
      for (const key of ['member', 'visit', 'orders', 'tips', 'saved', 'support-number', 'app-ask', 'news', 'own']) preview.memory.removeItem(key);
      joined = null;
      preview.notice.permission = 'default';
      return go('/');
    }
    if (button?.hasAttribute('data-phone')) {
      const names = Object.keys(kinds);
      preview.kind = names[(names.indexOf(preview.kind) + 1) % names.length];
      button.textContent = 'Phone: ' + preview.kind;
      return show(current);
    }
    if (button?.hasAttribute('data-next-day')) { // pretends that one day went by since you tapped an order button
      const orders = JSON.parse(preview.memory.getItem('orders') || '{}');
      const open = Object.values(orders).filter((o) => o.at && !o.rated && !o.never);
      if (!open.length) return tell('First open a business and tap its order button. Then tap “Next day”, and the website asks you how it was.');
      for (const o of open) { o.at -= 86400000; o.later = 0; }
      preview.memory.setItem('orders', JSON.stringify(orders));
      return go(current.startsWith('/b/') ? current : '/');
    }
    if (button?.hasAttribute('data-flight')) {
      flight = !flight;
      button.setAttribute('aria-pressed', flight);
      return show(current);
    }
    if (button) { set = button.dataset.set; preview.search = ''; return show(current); }
    const box = document.getElementById('photo-big');
    if (box.open) return box.close();
    const card = event.target.closest('a[data-save-card]');
    if (card) { event.preventDefault(); 
      const letters = atob(card.href.split(',')[1]); // the picture is written as text in the link
      return void save(card.download, new Blob([Uint8Array.from(letters, (l) => l.charCodeAt(0))], { type: card.href.slice(5).split(';')[0] }));
    }
    const photo = event.target.closest('a[href^="data:image"]');
    if (photo && !event.defaultPrevented) { event.preventDefault(); box.firstElementChild.src = photo.href; return box.showModal(); }
    const link = event.target.closest('a[href^="/"]');
    if (link?.getAttribute('href') === '/admin/data/contacts.csv') { event.preventDefault(); return void save('halalpreneur-contacts.csv', '\\uFEFF' + contactsFile); }
    if (link?.hasAttribute('download')) { event.preventDefault(); scrollTo(0, 0); return say('Preview: on the real website this saves a CSV file on your phone.'); }
    if (link) { event.preventDefault(); go(link.getAttribute('href')); }
    if (event.target.closest('a[href=""]')) { event.preventDefault(); return show(current); }
    // The order button and links of a made-up business lead to nobody, so we say what would happen.
    const away = event.target.closest('a[href^="https://wa.me"],a[href^="tel:"],a[href^="https://example.com"]');
    if (away && !event.defaultPrevented && !current.startsWith('/admin')) {
      event.preventDefault();
      const address = new URL(away.href);
      const message = address.searchParams.get('text');
      return tell(message ? 'This business is made up. A real one opens WhatsApp with this message: “' + message + '”'
        : address.protocol === 'tel:' ? 'This business is made up. A real one starts a phone call.' : 'This business is made up. A real one opens the founder’s own link.');
    }
    // A link to a place on the same page, like #request
    const place = event.target.closest('a[href^="#"]');
    if (place) { event.preventDefault(); document.getElementById(place.hash.slice(1))?.scrollIntoView(); }
  });
  addEventListener('submit', (event) => {
    if (event.defaultPrevented) return; // the page did it already
    const action = event.target.getAttribute('action');
    if (action?.startsWith('/admin/')) { event.preventDefault(); return adminSend(event.target, event.submitter); }
    if (action?.startsWith('/')) { event.preventDefault(); go(action + '?' + new URLSearchParams(new FormData(event.target))); }
  });
  showFromLink();
}</script></body></html>
`;
mkdirSync('preview', { recursive: true });
writeFileSync('preview/halalpreneur.html', result);
console.log(`preview/halalpreneur.html: ${Object.keys(sets.all).length} pages and ${Object.keys(admin).length} admin pages, ${(result.length / 1e6).toFixed(1)} MB`);
