// The first day online: builds the LIVE website, starts it with an empty database without any table,
// and does every job once, like real people. Run it with: npm run test:live   (after npm run setup)
// It works in a copy outside this folder, so your test database stays as it is.
import { execSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { liveBusinesses, waitingFounders } from '../test-data/made-up.mjs';
import { allTicks, browserTool, logIn, photoFile, send, sql, startSite } from './local-site.mjs';

let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
const title = (text) => console.log('\n' + text);

// ---------- A clean copy ----------
const here = process.cwd();
const copy = mkdtempSync(join(tmpdir(), 'live-'));
const leaveOut = ['node_modules', '.git', '.cloudflare', '.astro', '.dev.vars', 'preview', 'design'];
cpSync(here, copy, { recursive: true, filter: (from) => resolve(from) === here || !leaveOut.includes(basename(from)) });
symlinkSync(join(here, 'node_modules'), join(copy, 'node_modules'));
process.on('exit', () => { process.chdir(here); rmSync(copy, { recursive: true, force: true }); });
process.chdir(copy);
execSync('node scripts/test-settings.mjs');
const build = () => execSync('npm run build', { env: { ...process.env, LIVE: '1' }, stdio: ['ignore', 'ignore', 'inherit'] });
try { build(); } catch { build(); } // when other tests start at the same moment, the first try can fail

const { site, stop } = await startSite(4341);
const open = async (path, more = {}) => {
  const answer = await fetch(site + path, { headers: { 'sec-fetch-mode': 'navigate', ...more } });
  return { status: answer.status, headers: answer.headers, text: await answer.text() };
};
const wait = async (ready, seconds = 8) => {
  for (let i = 0; i < seconds * 10 && !ready(); i++) await new Promise((done) => setTimeout(done, 100));
  return ready();
};

const browser = await browserTool().launch();
const errors = [];
const tabs = [];
async function newTab() {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  context.setDefaultTimeout(8000);
  const tab = await context.newPage();
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => m.type() === 'error' && errors.push(m.text())); // also says when a safety rule stopped something
  tabs.push(tab);
  return tab;
}

try {
  title('Day one: an empty database');
  const clock = await fetch(site + '/cdn-cgi/local/scheduled?format=json');
  check('the daily clock works on an empty database', clock.ok && (await clock.text()).includes('ok'), clock.status);
  const home = (await Promise.all(Array.from({ length: 8 }, () => open('/')))).at(-1); // 8 visitors at the same moment
  check('the website made its tables by itself', sql('SELECT name FROM d1_migrations').length === readdirSync('migrations').length);
  check('Home opens, without any business', home.status === 200 && home.text.includes('Be one of the first 50') && home.text.includes('No match is lit yet') && !home.text.includes('Ummah in numbers'), home.status);
  const names = [...liveBusinesses, ...waitingFounders].flatMap((b) => [b.name, b.founder]);
  const files = readdirSync('.cloudflare/output', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`);
  const inside = files.filter((f) => names.some((name) => readFileSync(f, 'latin1').includes(Buffer.from(name).toString('latin1'))));
  check(`no made-up business in all ${files.length} files`, !inside.length, inside);
  check('no test page', (await open('/test/email')).status === 404);

  title('A founder sends the form');
  const secret = { whatsapp: '+447700900777', email: 'very-private@example.com', revenue: '₹1 lakh to ₹5 lakh' };
  const { photos, day, supports, featured, face, ...answers } = liveBusinesses[0];
  const form = new FormData();
  form.set('answers', JSON.stringify({ ...answers, ...secret, name: 'First Shop', sendId: crypto.randomUUID() }));
  for (const size of ['big', 'small']) form.set(`photo1-${size}`, new Blob([readFileSync(photoFile(photos[0]))]), 'a.jpg');
  const { ref } = await fetch(site + '/api/list', { method: 'POST', body: form, headers: { origin: site } }).then((r) => r.json());
  const row = () => sql('SELECT * FROM businesses WHERE ref = ?', ref)[0];
  check('it is saved, marked new, and not public', row()?.status === 'new' && !(await open('/explore')).text.includes('First Shop') && (await open('/b/first-shop')).status === 404, ref);

  title('MAS approves');
  const cookie = await logIn(site);
  await send(site, '/admin/do', { ref, action: 'note', note: 'only-for-mas-note' }, cookie);
  await send(site, '/admin/do', { ref, ...allTicks, action: 'approve' }, cookie);
  const page = await open('/b/first-shop');
  check('the page is live', page.status === 200 && page.text.includes('First Shop</h1>'));

  title('Visitors');
  await Promise.all([
    async () => {
      const tab = await newTab();
      await tab.goto(`${site}/explore`);
      await tab.fill('#find-text', 'cakes');
      await tab.tap('#find .btn');
      await tab.locator('#results a.lab:visible').first().tap();
      await tab.waitForURL('**/b/first-shop');
      check('search, and open the business', true);
      const order = await tab.locator('#order a').getAttribute('href');
      check('order: WhatsApp with the public number and the message', order.startsWith('https://wa.me/447700900210?text=Assalamu%20alaikum%2C%20I%20found%20First%20Shop'), order);
      await tab.evaluate(() => document.querySelector('#order a').addEventListener('click', (event) => event.preventDefault()));
      await tab.tap('#order a');
      check('the order tap is counted', await wait(() => sql("SELECT 1 FROM events WHERE kind = 'order'").length === 1));
      await tab.tap('.panel .support button');
      check('support is counted', await wait(() => sql('SELECT supports FROM live_businesses')[0].supports === 1));
      await tab.tap('button:text("Report this page")');
      await tab.fill('dialog [name=message]', 'secret-report-words');
      await tab.waitForTimeout(3100); // faster looks like a robot
      await tab.tap('text=Send report');
      await tab.locator('dialog .sent').waitFor();
      check('report arrives', sql('SELECT message FROM reports')[0]?.message === 'secret-report-words');
    },
    async () => {
      const tab = await newTab();
      await tab.goto(`${site}/member`);
      await tab.fill('.invite [name=name]', 'Private Visitor');
      await tab.fill('.invite [name=city]', 'Pune');
      await tab.locator('[name=by][value=email]').tap();
      await tab.fill('.invite [name=contact]', 'visitor-private@example.com');
      await tab.check('[name=agree]');
      await tab.waitForTimeout(3100);
      await tab.tap('[data-submit]');
      await tab.locator('[data-part=card]').waitFor();
      check('contact saved: member no. 1', sql('SELECT member_no, email FROM contacts')[0]?.member_no === 1);
    },
    async () => {
      const tab = await newTab();
      await tab.goto(`${site}/investors`);
      const fill = { name: 'Private Investor', email: 'investor-private@example.com', linkedin: 'linkedin.com/in/private-investor' };
      for (const [key, value] of Object.entries(fill)) await tab.fill(`[name=${key}]`, value);
      await tab.check('[name=agree]');
      await tab.waitForTimeout(5100);
      await tab.tap('text=Send my request');
      await tab.locator('.sent').waitFor();
      check('investor request arrives', sql('SELECT email FROM intro_requests')[0]?.email === fill.email);
    },
    async () => {
      const tab = await newTab();
      await tab.goto(`${site}/me`);
      await tab.tap('#install');
      await tab.waitForURL('**/app');
      check('“Add to my phone” shows the steps', await tab.locator('.app-steps .drawing').first().isVisible());
    },
  ].map((job) => job()));

  title('Link previews, sitemap, app');
  const tag = (text, name) => text.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];
  for (const path of ['/', '/explore', '/b/first-shop', '/list', '/list/form', '/investors', '/member', '/me', '/app', '/news', '/friday', '/about', '/privacy', '/terms']) {
    const { text } = await open(path);
    const picture = tag(text, 'og:image') ?? '';
    const file = picture.startsWith(site) ? await fetch(picture) : null;
    const size = file ? (await file.arrayBuffer()).byteLength : 0;
    // WhatsApp skips a picture that is too heavy. 600 KB is its limit
    check(`${path}: title, words and picture`, tag(text, 'og:title') && tag(text, 'og:description') && tag(text, 'og:url') === site + path && file?.headers.get('content-type') === 'image/jpeg' && size > 5000 && size < 600_000, [picture, size]);
  }
  check('a business shows its own photo', tag(page.text, 'og:image').includes('/photo/first-shop/') && tag(page.text, 'og:title') === 'First Shop, Hyderabad');
  const map = await open('/sitemap.xml');
  const places = [...map.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const answersOf = await Promise.all(places.map((place) => fetch(place).then((r) => r.status)));
  check('sitemap: every address works, and the business is in it', places.includes(`${site}/b/first-shop`) && answersOf.every((status) => status === 200) && map.headers.get('content-type').startsWith('application/xml'), [places, answersOf]);
  check('robots.txt shows the sitemap', (await open('/robots.txt')).text.includes(`Sitemap: ${site}/sitemap.xml`));
  const app = JSON.parse((await open('/manifest.webmanifest')).text);
  check('the app file and its icons', (await Promise.all([...app.icons, ...app.screenshots, { src: '/icons/apple.png', type: 'image/png' }].map(({ src, type }) => fetch(site + src).then((r) => r.headers.get('content-type') === type)))).every(Boolean));

  title('Safety');
  const [server, finished] = [await open('/about'), await open('/not-a-page')];
  for (const name of ['content-security-policy', 'permissions-policy', 'referrer-policy', 'strict-transport-security', 'x-content-type-options', 'x-frame-options'])
    check(`${name} is on all pages`, server.headers.get(name) && server.headers.get(name) === finished.headers.get(name), [server.headers.get(name), finished.headers.get(name)]);
  const stranger = await Promise.all(['/admin', `/admin/${ref}`, '/admin/data', '/admin/messages', '/admin/businesses.csv', '/admin/data/contacts.csv'].map((path) => open(path)));
  check('admin is closed for strangers', stranger.every((a) => (a.status === 401 || a.status === 303 || a.status === 302) && !a.text.includes('First Shop')), stranger.map((a) => a.status));
  // A robot that does not tell the size, and sends 2 MB in small parts
  const tooBig = await new Promise((done) => {
    const robot = request(site + '/api/report', { method: 'POST', headers: { origin: site, 'content-type': 'application/json', 'transfer-encoding': 'chunked' } }, (r) => {
      let text = '';
      r.on('data', (part) => (text += part)).on('error', () => done('closed'));
      // We answer before all parts came. Sometimes the test server in between then says "fetch failed": also closed
      r.on('end', () => done(r.statusCode === 500 && text.includes('TypeError: fetch failed') ? 'closed' : r.statusCode));
    });
    robot.on('error', () => done('closed'));
    for (let i = 0; i < 20; i++) robot.write('x'.repeat(100_000));
    robot.end();
  });
  check('a very big message without a size is stopped', tooBig === 413 || tooBig === 'closed', tooBig);

  const privateThings = [...Object.values(secret).filter((s) => s !== secret.revenue), '447700900777', ref, row().send_id, 'only-for-mas-note', 'secret-report-words', 'Private Visitor', 'visitor-private', 'Private Investor', 'investor-private', 'private-investor',
    readFileSync('.dev.vars', 'utf8').match(/ADMIN_KEY=(\w+)/)[1]];
  const everything = new Map();
  for (const path of [...places.map((place) => place.slice(site.length)), '/list/form', '/list/thanks', '/sitemap.xml', '/robots.txt', '/manifest.webmanifest', '/api/list', '/nothing']) {
    const { text, headers } = await open(path);
    everything.set(path, text + JSON.stringify([...headers]));
  }
  for (const f of files) everything.set(f, readFileSync(f, 'latin1'));
  const found = [...everything].flatMap(([where, text]) => privateThings.filter((thing) => text.includes(thing)).map((thing) => `${thing} in ${where}`));
  check(`${privateThings.length} private things are in none of ${everything.size} public pages and files`, !found.length, found);

  title('MAS edits, and removes');
  const edit = await open(`/admin/${ref}/edit`, { cookie });
  check('the edit page opens', edit.status === 200 && edit.text.includes(secret.email));
  await send(site, `/admin/${ref}/edit`, { ...answers, ...secret, name: 'Second Shop', whatsapp: secret.whatsapp }, cookie);
  check('edit: the public page has the new name, at the same address', (await open('/b/first-shop')).text.includes('Second Shop</h1>'));
  await send(site, '/admin/do', { ref, action: 'remove' }, cookie);
  check('remove: gone from the page, Explore and the sitemap', (await open('/b/first-shop')).status === 404 && !(await open('/explore')).text.includes('Second Shop') && !(await open('/sitemap.xml')).text.includes('first-shop'));
  const shot = tag(page.text, 'og:image').slice(site.length);
  check('remove: its photo is closed too', (await open(shot)).status === 404);
  await send(site, '/admin/do', { ref, action: 'delete', sure: 'yes' }, cookie);
  check('delete for ever: nothing is left', !sql('SELECT 1 FROM businesses').length && !sql('SELECT 1 FROM admin_notes').length && !sql('SELECT 1 FROM reports').length);
  check('no errors in the browser, and no safety rule stopped our own code', !errors.length, errors);
} catch (error) {
  check('the test stopped here', false, error.stack);
}
await browser.close();
stop();
console.log(bad ? `\n${bad} problem(s)` : '\nAll good: the live website is ready for its first day.');
process.exit(bad ? 1 : 0);
