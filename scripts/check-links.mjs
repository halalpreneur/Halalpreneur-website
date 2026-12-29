// Opens every page of the test website: does every link, photo and "opens a message" button lead somewhere?
// Run it with: npm run check   (after npm run setup)
import { loadLiveOnes, logIn, removeMadeUp, sql, startSite } from './local-site.mjs';

const { site, stop } = await startSite(4340);
const empty = !sql('SELECT 1 FROM live_businesses LIMIT 1').length;
if (empty) await loadLiveOnes(site, await logIn(site)); // without businesses there is little to check

const problems = [];
const outside = new Set();
const opened = new Map(); // address -> { status, html }
let checked = 0;
async function open(path) {
  if (!opened.has(path)) {
    const answer = await fetch(site + path, { headers: { 'sec-fetch-mode': 'navigate' } });
    const isPage = answer.headers.get('content-type')?.includes('text/html');
    // Without the scripts, because code can hold things that only look like links
    opened.set(path, { status: answer.status, html: isPage ? (await answer.text()).replace(/<script[\s\S]*?<\/script>/g, '') : (await answer.arrayBuffer(), '') });
  }
  return opened.get(path);
}

const todo = ['/', '/404', '/500', '/list/thanks', '/test/email'];
const done = new Set();
while (todo.length) {
  const page = todo.pop();
  if (done.has(page)) continue;
  done.add(page);
  const { html } = await open(page);
  if (!html) continue;
  const wrong = (text) => problems.push(`${page}: ${text}`);
  const hasId = (id) => html.includes(`id="${id}"`);

  for (const [, , raw] of html.matchAll(/\s(href|src|action)="([^"]*)"/g)) {
    checked++;
    const url = raw.replaceAll('&amp;', '&').replaceAll('&#38;', '&').replace(new RegExp(`^${site}(?=/)`), ''); // our own full address, for Google
    if (/^https:\/\//.test(url)) outside.add(url.split('?')[0]);
    else if (url === '' || /^(tel:\+|mailto:)/.test(url)) continue; // empty = the same page again
    else if (url.startsWith('#')) hasId(url.slice(1)) || wrong(`no place called ${url}`);
    else if (url.startsWith('/')) {
      const path = url.split(/[?#]/)[0];
      if (path.startsWith('/admin')) continue; // tested in test-admin.mjs
      const { status } = await open(path);
      if (status !== 200) wrong(`${url} does not work (${status})`);
      todo.push(path);
    } else wrong(`strange link "${url}"`);
  }
  for (const [, id] of html.matchAll(/data-opens="([^"]*)"/g)) hasId(id) || wrong(`no message called ${id}`);
  for (const [tag] of html.matchAll(/<a [^>]*target="_blank"[^>]*>/g))
    tag.includes('rel="noopener noreferrer"') || wrong(`rel is missing: ${tag}`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) wrong('needs exactly one h1');
}
if (empty) removeMadeUp();
stop();

console.log(`${[...done].filter((page) => opened.get(page).html).length} pages, ${checked} links and files checked. Links to other websites:`);
for (const url of outside) console.log('  ' + url);
if (problems.length) console.error(`\n${problems.length} problem(s):\n` + problems.join('\n'));
else console.log('No broken links.');
process.exit(problems.length ? 1 : 0);
