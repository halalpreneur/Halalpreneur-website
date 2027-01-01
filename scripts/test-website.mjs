// Tests the public website: does it show what MAS approved, do all buttons work, and is every private answer really private?
// Run it with: npm run test:website   (after npm run setup). It uses only made-up businesses.
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { liveBusinesses, waitingFounders } from '../test-data/made-up.mjs';
import { approve, browserTool, load, loadLiveOnes, loadMessages, loadMore, loadTips, loadVisitors, loadWaitingOnes, logIn, removeMadeUp, send, sendJson, sql, startSite } from './local-site.mjs';

let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
const title = (text) => console.log('\n' + text);

removeMadeUp();
if (sql('SELECT COUNT(*) AS n FROM businesses')[0].n) throw new Error('There are other businesses in the test database. Run "npm run setup" first.');
const { site, stop } = await startSite(4337);
const cookie = await logIn(site);
const open = async (path) => {
  const answer = await fetch(site + path, { headers: { 'sec-fetch-mode': 'navigate' } });
  return { status: answer.status, headers: answer.headers, text: await answer.text() };
};
const shows = async (word) => Object.fromEntries(await Promise.all(['/', '/explore', '/investors'].map(async (path) => [path, (await open(path)).text.includes(word)])));
const act = (ref, action, more = {}) => send(site, '/admin/do', { ref, action, ...more }, cookie);

title('With no business');
for (const path of ['/', '/explore', '/investors', '/list']) check(`${path} works`, (await open(path)).status === 200);

title('Before and after MAS approves');
const waiting = await loadWaitingOnes(site, cookie);
const bilal = { ref: waiting[4], name: 'Rahman Woodcraft', page: '/b/rahman-woodcraft' };
await act(bilal.ref, 'remove');
const nowhere = async () => Object.values(await shows(bilal.name)).every((seen) => !seen) && (await open(bilal.page)).status === 404;
check('not approved: nowhere', await nowhere());
await approve(site, cookie, bilal.ref);
const everywhere = await shows(bilal.name);
const page = await open(bilal.page);
check('approved: at once on Home, Explore and For investors', Object.values(everywhere).every(Boolean), everywhere);
check('approved: its own page works', page.status === 200 && page.text.includes('>Rahman Woodcraft</h1>'));
const photo = page.text.match(/\/photo\/rahman-woodcraft\/[\w-]+/)[0];
const picture = await open(photo);
check('its photo shows, and the phone may keep it', picture.status === 200 && picture.headers.get('content-type') === 'image/jpeg' && picture.headers.get('cache-control').includes('max-age=2592000'));
check('the browser always asks again for a page', page.headers.get('cache-control') === 'no-cache');
for (const [action, more] of [['remove', {}], ['fix', { words: 'x' }]]) {
  await act(bilal.ref, action, more);
  check(`${action}: gone at once, also the photo`, (await nowhere()) && (await open(photo)).status === 404);
  await approve(site, cookie, bilal.ref);
}
const waitingPhoto = JSON.parse(sql('SELECT photos FROM businesses WHERE ref = ?', waiting[0])[0].photos)[0];
for (const path of [`/photo/rahman-woodcraft/${waitingPhoto.split('/')[1]}-big`, `/photo/${waitingPhoto}-big`, '/photo/rahman-woodcraft/last-email-preview'])
  check(`a photo that is not live stays closed: ${path.slice(0, 32)}…`, (await open(path)).status === 404);
for (const path of ['/b/nothing-here', '/b/HP-234567', "/b/x'%20OR%201=1", '/b/%00', '/b/' + 'x'.repeat(500)]) check(`strange address ${path.slice(0, 24)}`, [400, 404].includes((await open(path)).status));

title('All 11 made-up businesses');
const refs = await loadLiveOnes(site, cookie);
await loadMessages(site);
await loadTips(site);
await loadMore(site, bilal.ref);
loadVisitors();
const live = sql('SELECT * FROM live_businesses');
const slugs = live.map((b) => b.slug);
check('12 live businesses', slugs.length === 12, slugs);
for (const slug of slugs) {
  const { status, text } = await open(`/b/${slug}`);
  const b = live.find((x) => x.slug === slug);
  const wanted = { whatsapp: `https://wa.me/${b.order_to.slice(1)}?text=Assalamu%20alaikum`, phone: `tel:${b.order_to}` }[b.order_by] ?? b.order_to;
  const button = [...text.matchAll(/<a class="btn full[^>]*>/g)].map(([tag]) => tag);
  check(`${slug}: order by ${b.order_by}`, status === 200 && button.length === 2 && button.every((tag) => tag.includes(`href="${wanted}`) && (b.order_by === 'phone' || tag.includes('rel="noopener noreferrer"'))), button);
}
const supported = sql('SELECT COUNT(*) AS n FROM supports')[0].n;
check('Ummah in numbers: real counts', new RegExp(`<b[^>]*>12</b> Muslim businesses in <b[^>]*>9</b>[\\s\\S]{0,60}supported <b[^>]*>${supported.toLocaleString('en-IN')}</b`).test((await open('/about')).text));
check('the featured founder has the big story', (await open('/list')).text.includes('See what Arif sells'));

title('A visitor on a phone');
const browser = await browserTool().launch();
const newPhone = async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  context.setDefaultTimeout(8000);
  await context.addInitScript(() => (navigator.share = async (what) => void (window.shared = what)));
  return context;
};
const phone = await newPhone();
const errors = [];
const watch = (p) => { p.on('pageerror', (e) => errors.push(e.message)); return p; };
const tab = watch(await phone.newPage());
const labels = () => tab.locator('#results [data-find]:visible h3').allTextContents();
try {
  await tab.goto(site);
  await tab.fill('#find-text', 'cakes');
  await tab.tap('#find .btn');
  await tab.waitForURL('**/explore?q=cakes**');
  check('search from Home', (await labels()).join() === 'Crumbs by Sana', await labels());
  for (const [q, wanted] of [['tutor', 'Math Mantra'], ['kurta', 'Noor Threads'], ['byriani', 'Zaytoon Kitchen']]) {
    await tab.fill('[name=q]', q);
    check(`search "${q}"`, (await labels()).join() === wanted, await labels());
  }
  await tab.fill('[name=q]', 'spaceship');
  check('search that finds nothing: one tap is enough to tell us', (await tab.inputValue('#need [name=words]')) === 'spaceship' && (await tab.locator('#need [data-ask] .btn').isVisible()));
  check('and the page is never empty', (await tab.locator('#more-title').textContent()) === 'While you are here' && (await tab.locator('#more-labels .lab').count()) === 4);
  await tab.goto(`${site}/explore?category=Food and drinks&city=Mumbai`);
  check('category and city from the address', (await labels()).join() === 'Dastarkhwan at Home', await labels());
  const strips = () => tab.locator('#results .why').allTextContents();
  await tab.goto(`${site}/explore?q=resin based gifts&city=Indore`);
  check('the label says why it is shown', (await strips()).join() === 'In Indore', await strips());
  check('close matches come after it, with their reason', (await tab.locator('#more-labels .why').allTextContents()).includes('Gifts, delivers to Indore'));
  await tab.goto(site);
  check('Home remembers the city', (await tab.inputValue('#find-city')) === 'Indore' && (await tab.locator('#hero-labels .why').first().textContent()) === 'In Indore');
  await tab.tap('#find-city');
  await tab.locator('#find-city').pressSequentially('kisha');
  await tab.tap('.cities li:has-text("Kishanganj")');
  check('a city without any business can be chosen', (await tab.inputValue('#find-city')) === 'Kishanganj');
  for (const [typed, wanted] of [['hydrabad', 'Hyderabad'], ['bangalore', 'Bengaluru'], ['Chota Gaon', 'Chota Gaon']]) {
    await tab.fill('#find-city', typed);
    await tab.locator('#find-text').focus();
    check(`city “${typed}” becomes ${wanted}`, (await tab.inputValue('#find-city')) === wanted, await tab.inputValue('#find-city'));
  }
  await tab.fill('#find-text', 'cake in mumbai');
  await tab.press('#find-text', 'Enter');
  await tab.waitForURL('**/explore?**');
  check('a city inside the words moves to the City box', (await tab.inputValue('#find-text')) === 'cake' && (await tab.inputValue('#find-city')) === 'Mumbai');
  await tab.tap('#clear');
  check('“Show everything” clears all', (await labels()).length === 12 && new URL(tab.url()).search === '' && (await tab.locator('#find [name=stage], #investors').count()) === 0);

  await tab.goto(`${site}/investors#founders`);
  const founders = () => tab.locator('.list a:visible h3').allTextContents();
  const all = (await founders()).length;
  await tab.tap('[data-stage=Building]');
  check('investors: stage is a filter here now', all > 1 && (await founders()).join() === 'HisaabBox', await founders());
  check('the old link still works', (await fetch(`${site}/explore?investors=yes`, { redirect: 'manual' })).headers.get('location') === '/investors#founders');

  title('Trust and orders');
  await tab.goto(`${site}/explore?q=cakes&city=Pune`);
  const rated = tab.locator('a[href="/b/crumbs-by-sana"] .rated').first();
  check('the rating has no gap', (await rated.locator('span:not(.vh)').last().textContent()) === '4.7 (41 ratings)', await rated.textContent());
  await tab.goto(`${site}/b/crumbs-by-sana`);
  const box = tab.locator('#checked');
  check('the box: the date, what MAS ticked, and what is not checked', /15 December 2026/.test(await box.innerText()) && (await box.locator('li').count()) >= 5 && (await box.innerText()).includes('Not checked: halal certificate, quality and payments.'), await box.innerText());
  check('the old words are gone everywhere', (await Promise.all(['/', '/terms', '/list', '/about', '/b/crumbs-by-sana'].map((p) => open(p)))).every((p) => !/does not verify|do not verify|not certify/.test(p.text)));
  const wish = (name) => tab.locator('.products li', { hasText: name }).locator('.btn').getAttribute('href').then((href) => decodeURIComponent(href.split('text=')[1]));
  check('“Order this”: product, price, and the city from the search bar', (await wish('Pink velvet')).endsWith('order:\n\nPink velvet cake, half kg\nPrice: ₹650\nCity: Pune'), await wish('Pink velvet'));
  check('another city: a clear word before they order', await tab.locator('#other-city').isVisible());
  await tab.fill('#my-city', 'hydrabad');
  await tab.locator('#my-city').blur();
  check('a new city goes into every message', (await wish('Wedding')).endsWith('Price: please tell me\nCity: Hyderabad') && !(await tab.locator('#other-city').isVisible()), await wish('Wedding'));
  check('the buying facts are short points, and empty ones are not there', (await tab.locator('.points dt').allTextContents()).join() === 'Delivery area,Ready in,How to pay,Returns,Good to know' && !/Delivery area|How to pay|Returns/.test((await open('/b/dastarkhwan-at-home')).text), await tab.locator('.points dt').allTextContents());
  check('“Order this” counts as an order tap', (await tab.locator('.products .btn[data-order="crumbs-by-sana"]').count()) === 4);

  const viewer = tab.locator('#viewer');
  const where = () => viewer.locator('p').textContent();
  await tab.tap('.top a[data-big], a[data-big] >> nth=0');
  check('a photo opens big', (await viewer.isVisible()) && (await where()).startsWith('1 of 4'), await where());
  const finger = await phone.newCDPSession(tab);
  const touch = (type, ...points) => finger.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
  await touch('touchStart', [320, 400]);
  for (const x of [260, 200, 120]) await touch('touchMove', [x, 402]);
  await touch('touchEnd');
  check('swipe: the next photo', (await where()).startsWith('2 of 4'), await where());
  const size = () => viewer.locator('.track img').nth(1).evaluate((img) => new DOMMatrix(getComputedStyle(img).transform).a);
  await touch('touchStart', [170, 400], [220, 400]);
  for (const d of [10, 30, 60]) await touch('touchMove', [170 - d, 400], [220 + d, 400]);
  await touch('touchEnd');
  check('two fingers: zoom', (await size()) > 2, await size());
  await touch('touchStart', [320, 400]);
  for (const x of [280, 220, 160, 120]) { await touch('touchMove', [x, 400]); await tab.waitForTimeout(20); } // a real finger does not jump
  await touch('touchEnd');
  check('one finger moves inside a zoomed photo', (await where()).startsWith('2 of 4'), await where());
  await tab.waitForTimeout(500); // Chrome ignores a tap while something still glides
  await viewer.locator('[data-zoom]').tap();
  check('the Zoom button brings it back', (await size()) === 1);
  await tab.keyboard.press('ArrowRight');
  check('arrow keys work too', (await where()).startsWith('3 of 4'), await where());
  await viewer.locator('text=Close').tap();
  check('Close', !(await viewer.isVisible()));

  title('A screen reader and the City box');
  const city = tab.locator('#my-city');
  const about = (name) => city.getAttribute(name);
  check('it is a combobox with a list', (await about('role')) === 'combobox' && (await about('aria-expanded')) === 'false' && (await tab.locator(`#${await about('aria-controls')}`).getAttribute('role')) === 'listbox');
  await city.fill('');
  await city.pressSequentially('luck');
  await tab.keyboard.press('ArrowDown');
  const active = tab.locator(`#${await about('aria-activedescendant')}`);
  check('it says how many cities, and which one is chosen', (await about('aria-expanded')) === 'true' && (await active.getAttribute('aria-selected')) === 'true' && (await active.textContent()) === 'Lucknow, Uttar Pradesh' && (await tab.locator('.to-city .vh[role=status]').textContent()).includes('Use the arrow keys'), await active.evaluate((e) => e.outerHTML));
  await tab.keyboard.press('Enter');
  check('Enter takes it and says it', (await city.inputValue()) === 'Lucknow' && (await about('aria-expanded')) === 'false' && (await tab.locator('.to-city .vh[role=status]').textContent()) === 'City: Lucknow');
  await tab.evaluate(() => localStorage.removeItem('city'));

  title('Support, share, report, investors');
  await tab.goto(`${site}/b/crumbs-by-sana`);
  const support = tab.locator('.support');
  check('support: the real count', (await support.textContent()).includes('214 people support Sana'));
  await support.locator('button').tap();
  await tab.locator('.support', { hasText: '215 people support Sana' }).waitFor();
  check('one tap saves and supports', (await support.locator('button').innerText()).trim() === 'Saved' && (await tab.locator('#toast').innerText()) === 'Saved on this phone. You support Sana.', await tab.locator('#toast').innerText());
  await tab.reload();
  check('after a reload it stays saved', (await support.locator('button').getAttribute('aria-pressed')) === 'true' && (await support.textContent()).includes('215 people'));
  await tab.evaluate(() => localStorage.removeItem('saved')); // the page forgets, the server does not
  await tab.reload();
  await support.locator('button').tap();
  await tab.locator('.support', { hasText: 'JazakAllahu' }).waitFor();
  check('this browser counts only once', (await support.textContent()).includes('215 people'), await support.textContent());
  const secondPhone = await newPhone();
  const other = watch(await secondPhone.newPage());
  await other.goto(`${site}/b/crumbs-by-sana`);
  await other.tap('.support button');
  await other.locator('.support', { hasText: '216 people' }).waitFor();
  check('another browser counts too', true);
  await other.tap('.support button');
  await other.locator('.support', { hasText: '215 people' }).waitFor();
  check('a second tap takes both back', (await other.locator('.support button').innerText()).trim() === 'Save and support');

  title('Saved, Me and the bar');
  await other.goto(`${site}/saved`);
  check('nothing saved: it says how', (await other.locator('#saved .shop').count()) === 0 && (await other.locator('#saved-text').innerText()).startsWith('Tap the heart'));
  const counted = () => sql("SELECT supports FROM live_businesses WHERE slug = 'glow-ritual'")[0].supports;
  const before = counted();
  await other.goto(`${site}/explore`);
  await secondPhone.route('**/api/support', (route) => route.abort());
  await other.tap('#results [data-save="glow-ritual"]');
  await other.waitForTimeout(300);
  check('a heart on a label does not open the shop', new URL(other.url()).pathname === '/explore');
  check('without internet nothing is counted yet', counted() === before);
  await secondPhone.unroute('**/api/support');
  await other.tap('.tabs a[href="/saved"]');
  await other.locator('#saved .shop').waitFor();
  check('Saved shows the shop', (await other.locator('#saved h3').allTextContents()).join() === 'Glow Ritual');
  await other.waitForTimeout(800);
  check('and the support is counted later', counted() === before + 1, [before, counted()]);
  await other.tap('.tabs a[href="/me"]');
  await other.locator('#saved .shop').waitFor();
  check('Me shows it too, with a lit heart', (await other.locator('#saved [data-save="glow-ritual"]').getAttribute('aria-pressed')) === 'true');
  check('one heart, no second support button', (await open('/b/glow-ritual')).text.match(/data-save="glow-ritual"/g).length === 1 && !/I support this/.test((await open('/b/glow-ritual')).text));
  await other.evaluate(() => localStorage.setItem('saved', JSON.stringify({ 'not-here-any-more': { on: true, told: true, at: 1 }, ...JSON.parse(localStorage.getItem('saved')) })));
  await other.goto(`${site}/saved`);
  await other.locator('#saved .shop').waitFor();
  check('a removed shop: a clear word', (await other.locator('#saved-text').innerText()) === '1 shop on this phone. One shop is not listed at the moment.', await other.locator('#saved-text').innerText());
  check('strange lists are harmless', (await Promise.all(["x' OR 1=1--", 'x,'.repeat(3000), '', '%00'].map((x) => open(`/saved/labels?shops=${encodeURIComponent(x)}`)))).every((a) => a.status < 500 && !a.text.includes('class="lab')));
  for (const height of [844, 600]) {
    await other.setViewportSize({ width: 390, height });
    await other.goto(`${site}/b/crumbs-by-sana`);
    const [order, bar] = [await other.locator('.orderbar').boundingBox(), await other.locator('.tabs').boundingBox()];
    check(`the bar never covers the order button (${height} px high)`, order.y + order.height <= bar.y + 1 && bar.y + bar.height <= height + 1, [order, bar]);
  }
  await other.goto(`${site}/list/form`);
  check('no bar in the form: one job at a time', (await other.locator('.tabs').count()) === 0);
  await other.goto(site);
  const small = await other.evaluate(() => [...document.querySelectorAll('.tabs a, .heart')].map((e) => e.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44).length);
  check('everything in the bar and every heart is big enough for a thumb', small === 0, small);
  const inMenu = async () => (await open('/about')).text.match(/<header[^]*?<\/header>/)[0].includes('href="/investors"');
  const openNow = sql('SELECT slug FROM live_businesses WHERE open_to_investors = 1').map((b) => b.slug);
  check(`${openNow.length} founders open to investors: not in the menu`, openNow.length < 10 && !(await inMenu()));
  sql('UPDATE live_businesses SET open_to_investors = 1');
  check('10 or more: it is in the menu', await inMenu());
  sql(`UPDATE live_businesses SET open_to_investors = 0 WHERE slug NOT IN (${openNow.map(() => '?').join()})`, ...openNow);
  await other.goto(`${site}/investors`);
  check('investors on a phone: what they sell and the city', (await other.locator('.list .sells').first().isVisible()) && (await other.locator('.list .where').first().innerText()).includes(', '));
  await secondPhone.close();

  await tab.tap('button:text("Share this page")');
  check('share: message and link', await tab.evaluate(() => window.shared?.url === `${location.origin}/b/crumbs-by-sana` && window.shared.text.startsWith('Assalamu alaikum, look at Crumbs by Sana')));

  await tab.tap('button:text("Report this page")');
  await tab.fill('[name=message]', 'The price is <b>not</b> right');
  await tab.waitForTimeout(3000); // faster than 3 seconds looks like a robot
  await tab.tap('text=Send report');
  await tab.locator('dialog .sent').waitFor();
  const report = sql('SELECT r.message, l.slug FROM reports r JOIN live_businesses l USING (business_id) ORDER BY r.id DESC LIMIT 1')[0];
  check('report: MAS gets it', report.slug === 'crumbs-by-sana' && report.message === 'The price is <b>not</b> right', report);

  await tab.goto(`${site}/investors#request`);
  const fill = { name: 'Test Investor', email: 'test@example.com', linkedin: 'instagram.com/wrong', note: 'Food, please' };
  for (const [key, value] of Object.entries(fill)) await tab.fill(`[name=${key}]`, value);
  await tab.selectOption('[name=business]', 'glow-ritual');
  await tab.locator('[name=agree]').check();
  await tab.waitForTimeout(5000);
  await tab.tap('text=Send my request');
  await tab.locator('.problem', { hasText: 'LinkedIn' }).waitFor();
  check('investor: a wrong link gets a clear answer, and the words stay', (await tab.inputValue('[name=note]')) === 'Food, please');
  await tab.fill('[name=linkedin]', 'linkedin.com/in/test');
  await tab.tap('text=Send my request');
  await tab.locator('.sent').waitFor();
  const request = sql('SELECT i.*, l.slug FROM intro_requests i JOIN live_businesses l USING (business_id) ORDER BY i.id DESC LIMIT 1')[0];
  // The emails. We pretend to be Resend, and use the real questions to the database.
  const ask = (text, values = []) => ({ bind: (...v) => ask(text, v), run: () => sql(text, ...values), first: async (key) => { const row = sql(text, ...values)[0]; return row ? (key ? row[key] : row) : null; } });
  globalThis.testSettings = { RESEND_API_KEY: 'x', NOTIFY_EMAIL: 'mas@example.com', SITE_URL: 'https://x.com', DB: { prepare: ask, batch: async (all) => all.map((a) => ({ results: a.run() })) } };
  const { tellAboutReport, tellAboutIntro } = await load('src/server/notify.ts');
  const { dailyMail } = await load('src/server/daily.ts');
  const realFetch = globalThis.fetch;
  const mails = [];
  globalThis.fetch = async (url, options) => (mails.push(JSON.parse(options.body)), Response.json({}));
  await tellAboutReport(1, request.business_id, 'https://x.com');
  await tellAboutIntro(1, request.business_id, 'Travel', 'https://x.com');
  await dailyMail();
  check('emails: report and investor at once, and one a day', mails.map((m) => m.subject.split(':')[0]).join() === 'Report about Glow Ritual,Investor request,Waiting for you' && /4 new businesses, .*5 new ratings, 2 reports, 2 investor requests/.test(mails[2].subject), mails.map((m) => m.subject));
  check('emails: nothing private inside', !/Test Investor|test@example|Food, please|not<|linkedin/i.test(JSON.stringify(mails)));
  mails.length = 0;
  sql("INSERT INTO reports (business_id, message) SELECT ?, 'robot' FROM (WITH RECURSIVE n (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20) SELECT i FROM n)", request.business_id);
  await tellAboutReport(2, request.business_id, 'https://x.com');
  check('a robot can’t use up the free emails', !mails.length);
  sql("DELETE FROM reports WHERE message = 'robot'");
  globalThis.fetch = realFetch;
  check('investor: MAS gets it', request.slug === 'glow-ritual' && request.email === 'test@example.com' && request.linkedin === 'https://linkedin.com/in/test', request);

  for (const path of ['/', '/explore', '/b/zaytoon-kitchen', '/investors']) {
    await tab.goto(site + path);
    check(`${path}: nothing is wider than the phone`, await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
} catch (error) {
  check('the test stopped here', false, error.message);
}
title('The smallest phone, 320 wide');
{
  const little = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const small = watch(await little.newPage());
  for (const path of ['/', '/explore', '/b/crumbs-by-sana', '/me', '/ask', '/list/form', '/investors']) {
    await small.goto(site + path);
    const wrong = await small.evaluate(() => ({
      wider: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      cut: [...document.querySelectorAll('.shop .city, .sheet b')].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0).map((e) => e.textContent),
    }));
    check(`${path}: nothing sticks out, no city or category is cut`, wrong.wider <= 0 && !wrong.cut.length, wrong);
  }
  await little.close();
}

check('no errors in the browser', !errors.length, errors);

title('A bad person who skips the pages');
const id = crypto.randomUUID();
const count = (table) => sql(`SELECT COUNT(*) AS n FROM ${table}`)[0].n;
const total = () => ['supports', 'reports', 'intro_requests'].map(count).join();
const start = total();
const tryIt = async (name, path, data, status, more) => {
  const answer = await sendJson(site, path, data, more);
  check(`${name}: ${status}`, answer.status === status && total() === start, [answer.status, await answer.text()]);
};
const intro = { name: 'X', email: 'x@example.com', linkedin: 'linkedin.com/in/x', agree: 'yes', seconds: 60 };
const words = { slug: 'glow-ritual', message: 'This is wrong', seconds: 60 };
await tryIt('support without a browser number', '/api/support', { slug: 'glow-ritual' }, 400);
await tryIt('support for a business that is not live', '/api/support', { slug: 'rukhsars-tiffin', browser: id }, 404);
await tryIt('support from another website', '/api/support', { slug: 'glow-ritual', browser: id }, 403, { origin: 'https://bad.example' });
await tryIt('report: too fast', '/api/report', { ...words, seconds: 1 }, 400);
await tryIt('report: the trap field', '/api/report', { ...words, 'leave-empty': 'x' }, 400);
await tryIt('report: too long', '/api/report', { ...words, message: 'x'.repeat(601) }, 400);
await tryIt('report: a business that is not live', '/api/report', { ...words, slug: 'rukhsars-tiffin' }, 404);
await tryIt('investor: no tick', '/api/intro', { ...intro, agree: '' }, 400);
await tryIt('investor: wrong email', '/api/intro', { ...intro, email: 'x' }, 400);
await tryIt('investor: a founder who said no', '/api/intro', { ...intro, business: 'zaytoon-kitchen' }, 400);
await tryIt('not a form at all', '/api/intro', [1, 2], 400);
await tryIt('a very long message', '/api/report', { ...words, message: 'x'.repeat(20_000) }, 413);
const many = [];
for (let i = 0; i < 12; i++) many.push((await sendJson(site, '/api/report', { ...words, seconds: 1 }, { 'cf-connecting-ip': 'one-robot' })).status);
check('more than 10 in a minute are stopped', many.at(-1) === 429, many);

title('Is every private answer private?');
// 1. Take every private thing out of the database
const rows = sql('SELECT * FROM businesses');
const isLive = (b) => b.status === 'approved';
const secrets = new Map(); // the secret -> what it is
const secret = (what, text) => text && String(text).length > 3 && secrets.set(String(text), what);
for (const b of rows) {
  secret('private WhatsApp', b.private_whatsapp.replace(/\D/g, ''));
  secret('private email', b.private_email);
  secret('revenue', b.private_revenue);
  secret('founder number', b.ref);
  secret('send number', b.send_id);
  secret('“Add more” link', b.more_code);
  secret('message to founder', b.to_founder);
  secret('time it was sent', b.agreed_at);
  if (!isLive(b)) for (const key of ['name', 'founder', 'line', 'about', 'order_to', 'slug']) secret(`not live: ${key}`, b[key]);
}
for (const n of sql('SELECT note FROM admin_notes')) secret('note', n.note);
for (const r of sql('SELECT message FROM reports')) secret('report', r.message);
for (const r of sql('SELECT * FROM intro_requests')) for (const key of ['name', 'email', 'linkedin', 'note']) secret(`investor ${key}`, r[key]);
for (const r of sql("SELECT words, ticket FROM ratings WHERE status <> 'shown'")) for (const key of ['words', 'ticket']) if (!r[key].startsWith('made-up')) secret(`rating not approved: ${key}`, r[key]);
for (const r of sql('SELECT code FROM rate_links')) secret('rating link', r.code);
for (const t of sql('SELECT * FROM shop_tips')) for (const key of ['shop', 'instagram', 'code']) secret(`shop tip ${key}`, t[key]);
for (const t of sql('SELECT ticket FROM tip_tickets')) secret('ticket of a helper', t.ticket);
for (const a of sql('SELECT answers FROM additions')) secret('answers that wait for MAS', JSON.parse(a.answers).proof);
for (const c of sql('SELECT * FROM contacts')) for (const key of ['name', 'whatsapp', 'email']) secret(`contact ${key}`, c[key].replace('+', ''));
for (const e of sql("SELECT DISTINCT visit FROM events WHERE visit NOT LIKE 'made-up%'")) secret('visit number', e.visit);
for (const s of sql("SELECT browser_id FROM supports WHERE browser_id NOT LIKE 'made-up%'")) secret('browser number', s.browser_id);
for (const name of readFileSync('.dev.vars', 'utf8').matchAll(/^\w+=(.+)$/gm)) secret('setting', name[1].trim());
// Some made-up founders use one number for both. That number is public then.
for (const b of live) for (const known of [b.order_to.replace(/\D/g, ''), b.name]) secrets.delete(known);
// 2. Open every public address like a stranger, and follow every link. Look at the whole source, and at the headers.
const seen = new Map();
const todo = ['/', '/explore', '/investors', '/list', '/about', '/privacy', '/terms', '/member', '/me', '/saved', '/saved/labels?shops=crumbs-by-sana,rukhsars-tiffin', '/suggest', '/news', '/friday', '/api/push', '/list/more/aaaaaaaaaaaaaaaaaaaaaaaa', '/api/more', '/api/suggest', '/api/tip-news', '/nothing', '/api/list', '/api/support', '/api/report', '/api/intro', '/api/count', '/api/interest', '/api/need', '/api/member', '/api/order', '/api/rate', '/rate/000000000000', '/b/rukhsars-tiffin', ...waiting.map((ref) => `/b/${ref}`)];
while (todo.length) {
  const path = todo.pop();
  if (seen.has(path)) continue;
  const { text, headers } = await open(path);
  seen.set(path, JSON.stringify([...headers]) + text);
  for (const [, link] of text.matchAll(/(?:href|src|action)="(\/[^"#]*)"/g)) if (!link.startsWith('/admin') && !seen.has(link)) todo.push(link.replaceAll('&amp;', '&'));
}
for (const f of readdirSync('.cloudflare/output/v1/workers/default/assets', { recursive: true, withFileTypes: true })) if (f.isFile()) seen.set(`file ${f.name}`, readFileSync(`${f.parentPath}/${f.name}`, 'latin1'));
for (const answer of [await sendJson(site, '/api/support', { slug: 'glow-ritual', browser: id }), await sendJson(site, '/api/report', words), await sendJson(site, '/api/intro', intro)]) seen.set(`answer of ${answer.url}`, await answer.text());
const found = [];
// The founder form shows all income steps as choices, so there the words alone say nothing about a founder.
const onlyChoice = (path, what) => what === 'revenue' && /list\/form|form\.(html|astro)/.test(path);
for (const [path, text] of seen) for (const [value, what] of secrets) if (!onlyChoice(path, what) && (text.includes(value) || text.includes(encodeURIComponent(value)))) found.push(`${what} in ${path}`);
check(`${secrets.size} private things, ${seen.size} pages and files: not one is public`, !found.length && secrets.size > 60 && seen.size > 50, found);
check('the test itself works: it does find a public answer', [...seen.values()].some((text) => text.includes('447700900210')));
const columns = sql("SELECT name FROM pragma_table_info('live_businesses')").map((c) => c.name);
check('the public table has no place for a private answer', !columns.some((c) => /private|ref|note|to_founder|agreed|send_id/.test(c)), columns);
// 3. The code: public pages may not even use the private reader
const code = readdirSync('src', { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && /\.(astro|ts)$/.test(f.name)).map((f) => `${f.parentPath}/${f.name}`);
const wrong = code.filter((f) => !/\/admin\/|server\/(businesses|messages|data|ratings-admin|more|tips)\.ts|pages\/(api|list)\/more|pages\/api\/(my|answer|bazaar)\.ts|pages\/my\/|layouts\/Admin/.test(f) && /server\/(businesses|messages|data|ratings-admin|more)'|readTips|countNewTips/.test(readFileSync(f, 'utf8')));
check('only admin uses the private readers', !wrong.length, wrong);

title('The database does not answer');
sql('ALTER TABLE live_businesses RENAME TO live_businesses_away');
try {
  for (const path of ['/', '/explore', '/investors', '/b/glow-ritual']) {
    const { status, text, headers } = await open(path);
    check(`${path}: a kind message`, status === 503 && text.includes('One moment, please') && text.includes('</html>') && headers.has('retry-after') && !/SQLITE|D1_ERROR|no such table/.test(text), status);
  }
  check('/list still works', (await open('/list')).text.includes('Start your listing'));
  for (const [path, data] of [['/api/support', { slug: 'glow-ritual', browser: id }], ['/api/report', words], ['/api/intro', { ...intro, business: 'glow-ritual' }]]) {
    const answer = await sendJson(site, path, data);
    const text = await answer.text();
    check(`${path}: says it is not saved`, answer.status === 503 && text.includes('not saved') && !text.includes('SQL'), text);
  }
  await tab.goto(`${site}/explore?q=cake`);
  if (process.env.SHOTS) await tab.screenshot({ path: `${process.env.SHOTS}/sorry.png` });
  sql('ALTER TABLE live_businesses_away RENAME TO live_businesses');
  await tab.tap('a:text("Try again")');
  await tab.locator('#results').waitFor();
  check('“Try again” brings the list back, with the same search', (await labels()).join() === 'Crumbs by Sana');
} finally {
  if (sql("SELECT 1 FROM sqlite_master WHERE name = 'live_businesses_away'").length) sql('ALTER TABLE live_businesses_away RENAME TO live_businesses');
}
const never = () => ({ bind: never, all: () => new Promise(() => {}) });
globalThis.testSettings = { DB: { prepare: never } };
const { allLive } = await load('src/server/live.ts');
const begin = Date.now();
const quiet = console.error;
console.error = () => {};
check('a database that never answers: the page waits 6 seconds, not for ever', (await allLive()) === null && Date.now() - begin < 7000);
console.error = quiet;

await browser.close();
removeMadeUp();
check('remove takes all made-up businesses out', count('businesses') === 0 && count('live_businesses') === 0 && ['supports', 'contacts', 'events', 'interests'].every((table) => count(table) === 0));
stop();

title('The live website');
const build = (more) => execSync('npm run build', { env: { ...process.env, ...more }, stdio: 'ignore' });
build({ LIVE: '1' });
try {
  const files = readdirSync('.cloudflare/output', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${f.parentPath}/${f.name}`);
  const names = [...liveBusinesses, ...waitingFounders].flatMap((b) => [b.name, b.founder]);
  const inside = files.flatMap((f) => names.filter((name) => readFileSync(f, 'utf8').includes(name)).map((name) => `${name} in ${f}`));
  check(`no made-up name in ${files.length} files`, !inside.length, inside);
  const real = await startSite(4338);
  const form = new FormData();
  form.set('answers', JSON.stringify({ ...liveBusinesses[0], sendId: '00000000-0000-4000-8000-000000000001' }));
  const answer = await fetch(real.site + '/api/list', { method: 'POST', body: form, headers: { origin: real.site } });
  check('it refuses made-up businesses', answer.status === 400 && count('businesses') === 0, answer.status);
  check('the test pages are not there', (await fetch(real.site + '/test/email')).status === 404);
  real.stop();
} finally {
  build({});
}
console.log(bad ? `\n${bad} problem(s)` : '\nAll good: the website shows only what MAS approved, and nothing private.');
process.exit(bad ? 1 : 0);
