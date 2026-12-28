// Packs the finished website into ONE file: preview/halalpreneur.html
// Claude publishes that file as the private preview link, so MAS can open it on his phone.
// Run it with: npm run preview:file
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname, relative } from 'node:path';

const built = '.cloudflare/output/v1/workers/default/assets'; // "npm run build" puts the website here
const read = (path) => readFileSync(join(built, path), 'utf8');
const files = readdirSync(built, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => '/' + relative(built, join(f.parentPath, f.name)));

// A photo or font as text, so it can live inside the one file
const types = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const asText = (path) =>
  `data:${types[extname(path)]};base64,${readFileSync(join(built, path)).toString('base64')}`;

const fonts = new Set();
const pages = {};
for (const file of files.filter((f) => f.endsWith('.html'))) {
  const html = read(file);
  // /index.html -> /     /explore/index.html -> /explore
  const address = file.replace(/(\/index)?\.html$/, '') || '/';

  // 1. The styles. The fonts are the same on all pages, so we keep them only once.
  let css = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g)].map((m) => read(m[1])).join('\n');
  css += [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  css = css.replace(/@font-face\s*{[^}]*}/g, (font) => {
    fonts.add(font.replace(/url\(["']?(\/fonts\/[^"')]+)["']?\)/, (_, path) => `url(${asText(path)})`));
    return '';
  });

  // 2. The scripts, in the order of the page
  const scripts = [...html.matchAll(/<script type="module"([^>]*)>([\s\S]*?)<\/script>/g)].map(([, attrs, code]) => {
    const src = attrs.match(/src="([^"]+)"/);
    return src ? read(src[1]) : code;
  });
  if (scripts.some((code) => /\bfrom\s*["']\.|\bimport\s*["'(]/.test(code)))
    throw new Error(`${file}: a script loads another script. make-preview.mjs can't pack that yet.`);

  // 3. The page itself
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1].replace(/<script type="module"[\s\S]*?<\/script>/g, '');
  pages[address] = { title: html.match(/<title>(.*?)<\/title>/)[1], css, body, scripts };
}

const photos = Object.fromEntries(files.filter((f) => f.startsWith('/photos/')).map((f) => [f, asText(f)]));
const json = (data) => JSON.stringify(data).replaceAll('<', '\\u003c');

const result = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Halalpreneur preview</title>
<meta name="claude:search" content="Tap-through preview of the Halalpreneur website, a directory of small businesses drawn like old matchbox labels in green, clay, coin yellow, violet and pink. Search changes the labels on the first screen, and a label maker shows how a business would look. All businesses are made up and the forms do not send.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${[...fonts].join('\n')}</style><style id="page-css"></style></head>
<body><div id="page"></div>
<dialog id="not-ready"><div class="in"><h3>Not built yet</h3><p>This page comes in a later step.</p>
<form method="dialog" class="row"><button class="btn ink">Close</button></form></div></dialog>
<script type="application/json" id="data">${json({ pages, photos })}</script>
<script>{
  const { pages, photos } = JSON.parse(document.getElementById('data').textContent);
  const nameOf = (address) => address.slice(1).replaceAll('/', '-') || 'home';
  const holder = document.getElementById('page');

  function show(address) {
    const page = pages[address];
    let body = page.body;
    for (const path in photos) body = body.replaceAll(path, photos[path]);
    document.title = page.title;
    document.getElementById('page-css').textContent = page.css;
    holder.innerHTML = body;
    for (const code of page.scripts) {
      const script = document.createElement('script');
      script.type = 'module';
      script.textContent = code;
      holder.append(script);
    }
    scrollTo(0, 0);
  }
  function go(address) {
    address = address.split(/[?#]/)[0].replace(/(.)\\/$/, '$1');
    if (!pages[address]) return document.getElementById('not-ready').showModal();
    if (location.hash.slice(1) === nameOf(address)) show(address);
    else location.hash = nameOf(address); // this calls showFromLink below
  }
  function showFromLink(event) {
    const address = Object.keys(pages).find((a) => nameOf(a) === location.hash.slice(1));
    if (address) show(address);
    else if (!event) show('/');
  }
  addEventListener('hashchange', showFromLink);
  addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="/"]');
    if (link) { event.preventDefault(); go(link.getAttribute('href')); }
  });
  addEventListener('submit', (event) => {
    const action = event.target.getAttribute('action');
    if (action?.startsWith('/')) { event.preventDefault(); go(action); }
  });
  showFromLink();
}</script></body></html>
`;
mkdirSync('preview', { recursive: true });
writeFileSync('preview/halalpreneur.html', result);
console.log(`preview/halalpreneur.html: ${Object.keys(pages).length} page(s), ${(result.length / 1e6).toFixed(1)} MB`);
