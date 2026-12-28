// Checks the finished website: does every link, photo and "opens a message" button lead somewhere?
// Run it with: npm run check   (after npm run build)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const built = '.cloudflare/output/v1/workers/default/assets';
const pages = readdirSync(built, { recursive: true, withFileTypes: true })
  .filter((f) => f.name.endsWith('.html'))
  .map((f) => relative(built, join(f.parentPath, f.name)));

const problems = [];
const outside = new Set();
let checked = 0;

for (const page of pages) {
  // Without the scripts, because code can hold things that only look like links
  const html = readFileSync(join(built, page), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
  const wrong = (text) => problems.push(`${page}: ${text}`);
  const hasId = (code, id) => code.includes(`id="${id}"`);

  for (const [, , raw] of html.matchAll(/\s(href|src|action)="([^"]*)"/g)) {
    checked++;
    const url = raw.replaceAll('&amp;', '&');
    if (/^https:\/\//.test(url)) outside.add(url);
    else if (/^(tel:\+|mailto:)/.test(url)) continue;
    else if (url.startsWith('#')) hasId(html, url.slice(1)) || wrong(`no place called ${url}`);
    else if (url.startsWith('/')) {
      const path = decodeURI(url.split(/[?#]/)[0]);
      if (path === '/admin') continue; // made by the server, tested in test-admin.mjs
      const file = path === '/' ? '/index.html' : path;
      if (!existsSync(join(built, file)) && !existsSync(join(built, `${file}.html`))) wrong(`${url} does not exist`);
    } else wrong(`strange link "${url}"`);
  }
  for (const [, id] of html.matchAll(/data-opens="([^"]*)"/g)) hasId(html, id) || wrong(`no message called ${id}`);
  for (const [tag] of html.matchAll(/<a [^>]*target="_blank"[^>]*>/g))
    tag.includes('rel="noopener noreferrer"') || wrong(`rel is missing: ${tag}`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) wrong('needs exactly one h1');
}

console.log(`${pages.length} pages, ${checked} links and files checked. Links to other websites:`);
for (const url of outside) console.log('  ' + url);
if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n` + problems.join('\n'));
  process.exit(1);
}
console.log('No broken links.');
