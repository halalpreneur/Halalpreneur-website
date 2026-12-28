// Packs the finished website into ONE file: preview/halalpreneur.html
// Claude publishes that file as the private preview link, so MAS can open it on his phone.
// Run it with: npm run preview:file
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, extname, relative, resolve } from 'node:path';
import { rolldown } from 'rolldown'; // comes with Astro, joins scripts that use each other
import { readAdminPages, words } from './admin-pages.mjs';

const built = '.cloudflare/output/v1/workers/default/assets'; // "npm run build" puts the website here
const read = (path) => readFileSync(join(built, path), 'utf8');

// A photo or font as text, so it can live inside the one file
const types = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const asText = (path) =>
  `data:${types[extname(path)]};base64,${readFileSync(join(built, path)).toString('base64')}`;

const fonts = new Set();
const styles = []; // many pages share the same styles, so we keep each one once
const keepOnce = (css) => (styles.includes(css) ? styles.indexOf(css) : styles.push(css) - 1);

// In the preview an address like /explore?q=cake can't be in the address bar, so the page asks the preview instead.
const usePreviewAddress = (code) =>
  code.replaceAll('location.search', 'preview.search').replaceAll('history.replaceState', 'preview.replaceState').replaceAll('location.assign', 'preview.go');

async function joinScript(path) {
  const bundle = await rolldown({ input: resolve(built, path.slice(1)) });
  const { output } = await bundle.generate({ format: 'iife' });
  await bundle.close();
  return output[0].code;
}

// "all" = the finished page (HTML) for each address
async function pack(all) {
  const pages = {};
  for (const [address, html] of Object.entries(all)) {

    // 1. The styles. The fonts are the same on all pages, so we keep them only once.
    let css = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g)].map((m) => read(m[1])).join('\n');
    css += [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    css = css.replace(/@font-face\s*{[^}]*}/g, (font) => {
      fonts.add(font.replace(/url\(["']?(\/fonts\/[^"')]+)["']?\)/, (_, path) => `url(${asText(path)})`));
      return '';
    });

    // 2. The scripts, in the order of the page
    const scripts = [];
    for (const [, attrs, code] of html.matchAll(/<script type="module"([^>]*)>([\s\S]*?)<\/script>/g)) {
      const src = attrs.match(/src="([^"]+)"/);
      if (!src && /\bfrom\s*["']\.|\bimport\s*["'(]/.test(code)) throw new Error(`${address}: this script can't be packed yet`);
      scripts.push(usePreviewAddress(src ? await joinScript(src[1]) : code));
    }

    // 3. The page itself
    const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1].replace(/<script type="module"[\s\S]*?<\/script>/g, '');
    pages[address] = { title: html.match(/<title>(.*?)<\/title>/)[1], css: keepOnce(css), body, scripts };
  }
  return pages;
}

// Build the website 4 times: with 0, 1, 5 and all made-up businesses. The last one stays as the normal build.
const sets = {};
let files;
for (const samples of ['0', '1', '5', 'all']) {
  execSync('npm run build', { env: { ...process.env, SAMPLES: samples }, stdio: ['ignore', 'ignore', 'inherit'] });
  files = readdirSync(built, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => '/' + relative(built, join(f.parentPath, f.name)));
  // /index.html -> /     /explore.html -> /explore
  const addressOf = (file) => file.replace(/(\/index)?\.html$/, '') || '/';
  sets[samples] = await pack(Object.fromEntries(files.filter((f) => f.endsWith('.html')).map((f) => [addressOf(f), read(f)])));
}

// Admin is not a finished page: our server makes it. So we start the website and take the pages from there.
const admin = await pack(await readAdminPages());

const photos = Object.fromEntries(files.filter((f) => f.startsWith('/photos/')).map((f) => [f, asText(f)]));
const json = (data) => JSON.stringify(data).replaceAll('<', '\\u003c');

const result = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Halalpreneur preview</title>
<meta name="claude:search" content="Tap-through preview of the Halalpreneur website, a directory of Muslim businesses drawn like old matchbox labels in green, clay, coin yellow, violet and pink. You can search, open every business page, tap I support this, and switch between 0, 1, 5 and 10 businesses at the top. You can fill the whole founder form with photos, see the page grow while you type, and see the notification email. The Admin button opens the private admin page with a login, a list of new businesses, a checklist and ready WhatsApp messages. All businesses are made up and the forms only pretend to send.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${[...fonts].join('\n')}</style><style id="page-css"></style>
<style>#switch{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:6px 16px;background:#4A0D1A;color:#FFF3DC;font:600 14px/1.3 Anek,sans-serif}
#switch button{min-width:44px;min-height:44px;border:1px solid #FFF3DC;border-radius:6px;background:none;color:inherit;font:inherit;cursor:pointer}
#switch button[aria-pressed=true]{background:#FFC72E;border-color:#FFC72E;color:#4A0D1A}
#say{flex-basis:100%;margin:0}
#photo-big{width:min(900px,94vw)}#photo-big img{width:100%;border-radius:6px}</style></head>
<body><div id="switch" role="group" aria-label="Only in this preview: how many businesses"><span>Businesses to show:</span>
<button data-set="0">0</button><button data-set="1">1</button><button data-set="5">5</button><button data-set="all">10</button><button data-admin>Admin</button><p id="say" role="status" hidden></p></div>
<div id="page"></div><dialog id="photo-big"><img alt="The photo, big"></dialog>
<script type="application/json" id="data">${json({ sets, admin, styles, photos })}</script>
<script>{
  const { sets, admin, styles, photos } = JSON.parse(document.getElementById('data').textContent);
  const nameOf = (address) => address.slice(1).replaceAll('/', '-') || 'home';
  const holder = document.getElementById('page');
  let set = 'all';
  let current = '/';
  // The pages ask this for the part of the address after "?"
  window.preview = { search: '', replaceState: (a, b, url) => (preview.search = url.match(/[?].*/)?.[0] ?? '') };

  // There is no server in the preview. This pretends to be /api/list, so nothing is sent or saved.
  const realFetch = window.fetch;
  window.fetch = async (url, options) => {
    if (url === '/admin/do') throw new Error('The preview has no server, so it can’t save a photo.');
    if (url !== '/api/list') return realFetch(url, options);
    if (options?.method !== 'POST') return Response.json({ turnstile: '' });
    await new Promise((done) => setTimeout(done, 900));
    const letters = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
    return Response.json({ ref: 'HP-' + Array.from({ length: 6 }, () => letters[Math.floor(Math.random() * letters.length)]).join(''), photosMissing: 0 });
  };

  // ---------- Admin: only pretends. The pages are real, but nothing is checked or saved here. ----------
  let loggedIn = false;
  let find = ''; // what was typed in the search of admin
  let sayNext = ''; // a message for the page that opens next
  let toFounder = ''; // what was ticked and written for the founder
  const say = (text) => { const p = document.getElementById('say'); p.textContent = text; p.hidden = !text; };
  // /admin?show=needs a fix  ->  /admin/show/needs-a-fix
  function adminAddress(address, search) {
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
    const action = data.get('action');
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

  function show(address) {
    say(sayNext);
    sayNext = '';
    const isAdmin = address.startsWith('/admin');
    if (isAdmin && !loggedIn) { address = '/admin/login'; say('Preview: write anything as the key, then tap Log in. The real one needs your secret key.'); }
    const page = (isAdmin ? admin[address] : sets[set][address]) ?? sets[set]['/404'];
    current = address;
    let body = isAdmin ? putWords(page.body) : page.body;
    for (const path in photos) body = body.replaceAll(path, photos[path]);
    document.title = page.title;
    document.getElementById('page-css').textContent = styles[page.css];
    for (const button of document.querySelectorAll('#switch button')) button.setAttribute('aria-pressed', button.dataset.set === set);
    holder.innerHTML = body;
    for (const code of page.scripts) {
      const script = document.createElement('script');
      script.textContent = '{(() => {' + code + '\\n})()}'; // runs at once, before a fast tap on Back
      holder.append(script);
    }
    if (isAdmin && find) for (const item of holder.querySelectorAll('.inbox li')) item.hidden = !item.textContent.toLowerCase().includes(find.toLowerCase());
    document.querySelector('[data-admin]').textContent = isAdmin ? 'Website' : 'Admin';
    scrollTo(0, 0);
  }
  function go(url) {
    let [address, search] = url.split('#')[0].split('?');
    if (address === '/admin') address = adminAddress(address, search);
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
    if (button) { set = button.dataset.set; preview.search = ''; return show(current); }
    const box = document.getElementById('photo-big');
    if (box.open) return box.close();
    const photo = event.target.closest('a[href^="data:image"]');
    if (photo) { event.preventDefault(); box.firstElementChild.src = photo.href; return box.showModal(); }
    const link = event.target.closest('a[href^="/"]');
    if (link?.hasAttribute('download')) { event.preventDefault(); scrollTo(0, 0); return say('Preview: on the real website this saves a CSV file on your phone.'); }
    if (link) { event.preventDefault(); go(link.getAttribute('href')); }
    // A link to a place on the same page, like #request
    const place = event.target.closest('a[href^="#"]');
    if (place) { event.preventDefault(); document.getElementById(place.hash.slice(1))?.scrollIntoView(); }
  });
  addEventListener('submit', (event) => {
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
