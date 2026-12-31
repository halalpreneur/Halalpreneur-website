// Tests "Add to my phone" and the days without internet: Instagram, Android, iPhone, laptop, and a phone in flight mode.
// Run it with: npm run test:app   (after npm run setup). Add a folder name to get screenshots: npm run test:app -- shots
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { adminKey, browserTool, loadLiveOnes, logIn, removeMadeUp, send, sql, startSite } from './local-site.mjs';

let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
const title = (text) => console.log('\n' + text);
const folder = process.argv[2];
if (folder) mkdirSync(folder, { recursive: true });
const shot = (tab, name, full = false) => folder && tab.screenshot({ path: `${folder}/${name}.png`, fullPage: full });

removeMadeUp();
let { site, stop } = await startSite(4346);
const cookie = await logIn(site);
await loadLiveOnes(site, cookie);

const agents = {
  android: 'Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1',
  instagramAndroid: 'Mozilla/5.0 (Linux; Android 15; SM-A155F; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/155.0.0.0 Mobile Safari/537.36 Instagram 410.0.0.0 Android',
  instagramIphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 410.0.0.0 (iPhone16,1)',
};
const browser = await browserTool().launch();
const errors = [];
async function phone(agent, more = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', userAgent: agents[agent], ...more });
  context.setDefaultTimeout(8000);
  const tab = await context.newPage();
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED|ERR_CONNECTION_REFUSED|Failed to load resource|Failed to fetch/.test(m.text()) && errors.push(m.text()));
  return { context, tab };
}
// Pretends that the browser offers to install, like Chrome on Android
const canInstall = (tab) => tab.evaluate(() => {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => { window.prompted = (window.prompted ?? 0) + 1; }, userChoice: Promise.resolve({ outcome: window.answer ?? 'dismissed' }) });
  dispatchEvent(event);
  return event.defaultPrevented;
});
const kept = (tab) => tab.evaluate(async () => {
  const all = [];
  for (const box of await caches.keys()) for (const r of await (await caches.open(box)).keys()) all.push(`${box} ${new URL(r.url).pathname}`);
  return all;
});
const until = async (ready, seconds = 10) => { for (let i = 0; i < seconds * 10; i++) { if (await ready()) return true; await new Promise((done) => setTimeout(done, 100)); } return false; };

try {
  title('Inside Instagram');
  for (const [agent, name, way] of [['instagramAndroid', 'Chrome', 'intent://'], ['instagramIphone', 'Safari', 'instagram://extbrowser/?url=']]) {
    const { context, tab } = await phone(agent);
    await tab.goto(`${site}/app`);
    const box = tab.locator('.app-top [data-outside]');
    check(`${agent}: one button for ${name}`, (await box.locator('[data-way]').innerText()) === `Open in ${name}` && (await box.locator('[data-way]').getAttribute('href')).startsWith(way), await box.locator('[data-way]').getAttribute('href'));
    check(`${agent}: “Copy link” and the way by hand are always there`, (await box.locator('[data-copy-out]').isVisible()) && (await box.locator('[data-by-hand]').isVisible()));
    check(`${agent}: no install button that can’t work`, !(await tab.locator('#add-now').isVisible()));
    await shot(tab, `app-${agent}`, true);
    await tab.goto(`${site}/explore`);
    await tab.tap('#results [data-save="glow-ritual"]');
    check(`${agent}: not at once`, !(await tab.locator('#app-ask').isVisible()));
    await tab.locator('#app-ask').waitFor();
    check(`${agent}: asked after a heart, and the shop goes along`, decodeURIComponent(await tab.locator('#app-ask [data-way]').getAttribute('href')).includes('/app?moved=glow-ritual') && !(await tab.locator('#app-ask-yes').isVisible()));
    await shot(tab, `ask-${agent}`);
    const first = await tab.locator('#app-ask [data-way]').getAttribute('href');
    await tab.evaluate(() => addEventListener('click', (e) => e.target.closest('[data-way]') && e.preventDefault()));
    await tab.tap('#app-ask [data-way]');
    check(`${agent}: the button did nothing? The next tap tries another way`, await until(async () => (await tab.locator('#app-ask [data-way]').getAttribute('href')) !== first, 4));
    await context.close();
  }

  title('Android');
  const { context, tab } = await phone('android');
  const supports = () => sql("SELECT COUNT(*) AS n FROM supports WHERE browser_id NOT LIKE 'made-up%'")[0].n;
  const supported = supports();
  await tab.goto(`${site}/explore?moved=glow-ritual,x%27OR,&q=cake`);
  check('the saved shop came along, and the address is clean', (await tab.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('saved'))).join())) === 'glow-ritual' && new URL(tab.url()).search === '?q=cake', tab.url());
  check('and it does not count as a second support', supports() === supported);
  await tab.goto(`${site}/explore`);
  check('the browser does not ask by itself', await canInstall(tab));
  await tab.waitForTimeout(4200);
  check('a visitor who only looks is not asked', !(await tab.locator('#app-ask').isVisible()));
  await tab.tap('#results [data-save="crumbs-by-sana"]');
  await tab.locator('#app-ask').waitFor();
  await shot(tab, 'ask-android');
  await tab.tap('#app-ask-no');
  await tab.tap('#results [data-save="noor-prints"], #results [data-save]:not([data-save="glow-ritual"]):not([data-save="crumbs-by-sana"])');
  await tab.waitForTimeout(4200);
  check('“Not now”: quiet', !(await tab.locator('#app-ask').isVisible()));
  const next = await tab.evaluate(() => Math.round((JSON.parse(localStorage.getItem('app-ask')).next - Date.now()) / 86_400_000));
  check('for 4 weeks', next === 28, next);
  // Come back from an order, 5 weeks later
  const later = (more) => tab.evaluate((it) => localStorage.setItem('app-ask', JSON.stringify({ times: 1, next: 0, ...it })), more);
  await later({});
  await tab.goto(`${site}/b/dastarkhwan-at-home`);
  await canInstall(tab);
  await tab.evaluate(() => addEventListener('click', (e) => e.target.closest('[data-order]') && e.preventDefault()));
  await tab.locator('.btn[data-order]:visible').first().tap();
  await tab.waitForTimeout(4200);
  check('while they order, nothing is in the way', !(await tab.locator('#app-ask').isVisible()));
  await tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await tab.locator('#app-ask').waitFor();
  const covers = await tab.evaluate(() => { const a = document.querySelector('#app-ask .lab').getBoundingClientRect(); return [...document.querySelectorAll('.orderbar:not([hidden]), .tabs')].some((el) => { const b = el.getBoundingClientRect(); return b.height && a.bottom > b.top + 1 && a.top < b.bottom; }); });
  check('asked when they are back, and it covers no button at the bottom', !covers);
  await shot(tab, 'ask-after-order');
  await later({ times: 3 });
  await tab.reload();
  await canInstall(tab);
  await tab.tap('.support [data-save]');
  await tab.waitForTimeout(4200);
  check('after 3 times never again', !(await tab.locator('#app-ask').isVisible()));
  await tab.goto(`${site}/app`);
  check('/app: the steps of Android only', (await tab.locator('[data-way-for=android]').isVisible()) && !(await tab.locator('[data-way-for=iphone]').isVisible()) && !(await tab.locator('.app-qr').isVisible()));
  await shot(tab, 'app-android-steps', true);
  await tab.evaluate(() => (window.answer = 'accepted'));
  await canInstall(tab);
  await tab.tap('#add-now');
  await tab.locator('[data-show=added]').waitFor();
  check('/app: one tap opens the question of the browser', (await tab.evaluate(() => window.prompted)) === 1);
  check('installed: never asked again', await tab.evaluate(() => JSON.parse(localStorage.getItem('app-ask')).done));

  title('iPhone');
  const apple = await phone('iphone', { viewport: { width: 393, height: 852 } });
  await apple.tab.goto(`${site}/app?moved=glow-ritual,crumbs-by-sana`);
  check('/app: only the steps of iPhone, with Apple’s words', (await apple.tab.locator('[data-way-for=iphone]').innerText()).includes('Add to Home Screen') && !(await apple.tab.locator('[data-way-for=android]').isVisible()));
  const [moved] = (await apple.context.cookies()).filter((c) => c.name === 'moved');
  check('the saved shops wait for the app, one day', !!moved && moved.value.split('.').length === 2 && moved.expires - Date.now() / 1000 < 86_401, moved);
  await shot(apple.tab, 'app-iphone', true);
  // The app on an iPhone: empty memory, only the cookies came along
  const app = await phone('iphone', { viewport: { width: 393, height: 852 } });
  await app.context.addCookies([moved]);
  await app.context.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true });
    const real = matchMedia;
    window.matchMedia = (q) => (q.includes('standalone') ? { matches: true, addEventListener() {} } : real(q));
  });
  const view = await app.context.newCDPSession(app.tab);
  await view.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] });
  await app.tab.goto(`${site}/saved`);
  await app.tab.locator('#saved .shop').nth(1).waitFor();
  check('in the app: the saved shops are there, and the cookie is gone', (await app.tab.locator('#saved .shop').count()) === 2 && !(await app.context.cookies()).some((c) => c.name === 'moved'));
  for (const page of ['/me', '/app', '/', '/b/glow-ritual']) {
    await app.tab.goto(site + page);
    const buttons = await app.tab.locator('[data-install]').evaluateAll((all) => all.filter((el) => el.getClientRects().length).length);
    check(`in the app: no install button on ${page}`, buttons === 0 && !(await app.tab.locator('#add-now').isVisible()), buttons);
  }
  check('in the app: a back arrow where the bar does not lead', await app.tab.locator('#go-back').isVisible());
  check('opened as an app: counted once for a visit', await until(() => sql("SELECT COUNT(*) AS n FROM events WHERE kind = 'app' AND detail = 'opened'")[0].n === 1));

  title('Laptop');
  const laptop = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });
  const big = await laptop.newPage();
  await big.goto(`${site}/app`);
  await big.locator('.qr').screenshot({ path: '.astro/qr.png' });
  const size = await big.locator('.qr svg').boundingBox();
  const pixels = await big.evaluate(async (data) => {
    const img = new Image();
    img.src = data;
    await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    const pen = canvas.getContext('2d');
    pen.drawImage(img, 0, 0);
    return { width: img.width, height: img.height, data: [...pen.getImageData(0, 0, img.width, img.height).data] };
  }, `data:image/png;base64,${readFileSync('.astro/qr.png').toString('base64')}`);
  const read = createRequire(import.meta.url)('jsqr')(Uint8ClampedArray.from(pixels.data), pixels.width, pixels.height);
  check('the QR code can be read and opens this page', read?.data === `${site}/app` && size.width > 150, read?.data);
  await shot(big, 'app-laptop', true);
  await laptop.close();

  title('Without internet');
  const fly = await phone('android');
  const f = fly.tab;
  await f.goto(`${site}/`);
  check('the helper is on the phone', await f.evaluate(() => navigator.serviceWorker.ready.then(() => true)));
  await f.goto(`${site}/explore`);
  await f.goto(`${site}/b/crumbs-by-sana`); // only looked at
  await f.goto(`${site}/explore`);
  await f.tap('#results [data-save="glow-ritual"]'); // saved, never opened
  check('a heart keeps the page of the shop', await until(async () => { const all = await kept(f); return all.includes('mine /b/glow-ritual') && all.includes('mine /saved/labels/glow-ritual') && all.some((x) => x.startsWith('mine /photo/glow-ritual/')); }));
  // Private pages: opened on the same phone, with the login of MAS
  await f.goto(`${site}/admin`);
  await f.fill('[name=key]', adminKey());
  await f.press('[name=key]', 'Enter');
  await f.locator('.admin-top').waitFor();
  const { more_code: code } = sql("SELECT more_code FROM businesses WHERE name = 'Crumbs by Sana'")[0];
  const ref = sql("SELECT ref FROM businesses WHERE name = 'Crumbs by Sana'")[0].ref;
  const rate = sql('SELECT code FROM rate_links LIMIT 1')[0].code;
  for (const page of ['/admin', `/admin/${ref}`, '/admin/data', `/list/more/${code}`, `/rate/${rate}`, '/list/form', '/b/crumbs-by-sana/kit', '/list/thanks']) await f.goto(site + page);
  await f.waitForTimeout(600);
  const all = (await kept(f)).filter((x) => !x.startsWith('files ')); // scripts hold no answers
  check(`no private page is on the phone (${all.length} things are)`, !all.some((x) => /admin|\/more|\/rate|\/form|\/kit|thanks|\/api/.test(x)), all);
  const texts = await f.evaluate(async () => { let t = ''; for (const box of await caches.keys()) { const c = await caches.open(box); for (const r of await c.keys()) if (!/photo|icons|fonts/.test(r.url)) t += await (await c.match(r)).text(); } return t; });
  check('and none of their words', ![ref, code, rate].some((secret) => texts.includes(secret)));
  await fly.context.clearCookies();

  stop(); // the server is really gone, and the phone is in flight mode
  await fly.context.setOffline(true);
  const strip = () => f.locator('#offline').innerText();
  await f.goto(`${site}/`);
  check('Home opens, and says how old it is', (await f.locator('.brand').first().isVisible()) && /^You are offline\. This page is from .+ Prices may be different today\./.test(await strip()), await strip());
  await shot(f, 'offline-home');
  await f.goto(`${site}/explore?q=cake`);
  check('Explore: searching works', (await f.locator('#results .shop:visible h3').first().innerText()) === 'Crumbs by Sana');
  check('Explore says it too', (await strip()).startsWith('You are offline'));
  await f.goto(`${site}/saved`);
  await f.locator('#saved .shop').waitFor();
  check('Saved: the shop, and the day of its price', (await f.locator('#saved h3').innerText()) === 'Glow Ritual' && (await f.locator('#saved-text').innerText()).includes('as they were on'), await f.locator('#saved-text').innerText());
  check('Saved: also the shops they saw before', (await until(async () => (await f.locator('#seen .seen b').allTextContents()).join() === 'Crumbs by Sana, Hyderabad')));
  await f.waitForTimeout(400);
  check('their photos are there', await f.evaluate(() => [...document.querySelectorAll('#saved img, #seen img')].filter((i) => i.getClientRects().length && i.complete).every((i) => i.naturalWidth > 0)));
  await shot(f, 'offline-saved', true);
  await f.tap('#saved a.lab');
  await f.waitForURL('**/b/glow-ritual');
  check('a saved shop opens, never opened before', (await f.locator('h1').innerText()) === 'Glow Ritual' && (await strip()).startsWith('You are offline'));
  await shot(f, 'offline-shop');
  await f.goto(`${site}/b/dastarkhwan-at-home`);
  check('a shop that is not on the phone: a kind page with the others', (await f.locator('h1').innerText()) === 'No internet at the moment' && (await until(async () => (await f.locator('#seen .seen').count()) === 2)));
  await shot(f, 'offline-unknown', true);
  await f.goto(`${site}/list/form`);
  check('the founder form: the kind page too', (await f.locator('h1').innerText()) === 'No internet at the moment');
  const other = await fly.context.newPage();
  check('admin: nothing at all', await other.goto(`${site}/admin`).then(() => false, () => true));
  await other.close();
  await f.goto(`${site}/me`);
  check('Me opens', (await f.locator('#hello').innerText()) === 'Me');
  await f.goto(`${site}/saved`);

  title('Internet is back, and a new version');
  const file = '.cloudflare/output/v1/workers/default/assets/sw.js';
  const old = readFileSync(file, 'utf8');
  const offlineSince = () => f.evaluate(async () => (await (await caches.open('pages')).match('/offline'))?.headers.get('X-Kept-On')).catch(() => before);
  const before = await offlineSince();
  await f.evaluate(async () => (await caches.open('files')).put('/_astro/old-script.js', new Response('1')));
  writeFileSync(file, old + '\n// a new version\n');
  ({ site, stop } = await startSite(4346));
  const again = await logIn(site);
  sql("UPDATE live_businesses SET line = 'A brand new line' WHERE slug = 'glow-ritual'");
  await fly.context.setOffline(false);
  check('the page comes new by itself', await until(async () => !(await f.locator('#offline').isVisible().catch(() => true)) && (await f.locator('#saved .what').innerText().catch(() => '')) === 'A brand new line'));
  await f.goto(`${site}/me`);
  check('a new version starts by itself at the next page', await until(async () => (await offlineSince()) !== before));
  check('a script of the old version stays, until no kept page needs it', await until(() => f.evaluate(async () => !!(await (await caches.open('files')).match('/_astro/old-script.js'))?.headers.get('X-Left-On'))));
  writeFileSync(file, old);
  // Asleep for an hour in the phone
  await f.goto(`${site}/b/glow-ritual`);
  await f.evaluate(() => {
    window.sameOldPage = true;
    const real = Date.now;
    const state = (value) => { Object.defineProperty(document, 'visibilityState', { value, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
    state('hidden');
    Date.now = () => real() + 3_600_000;
    state('visible');
  });
  check('an app that slept for an hour shows a new page', await until(async () => !(await f.evaluate(() => window.sameOldPage).catch(() => true))));
  // MAS removes the shop
  await send(site, '/admin/do', { ref: sql("SELECT ref FROM businesses WHERE name = 'Glow Ritual'")[0].ref, action: 'remove' }, again);
  await f.goto(`${site}/saved`);
  check('a removed shop leaves the phone', await until(async () => !(await kept(f)).some((x) => x.includes('glow-ritual') && x.startsWith('mine'))), await kept(f));
  check('no errors in the browser', !errors.length, errors);
} catch (error) {
  for (const context of browser.contexts()) for (const tab of context.pages()) console.log('It was here:', tab.url(), await tab.locator('h1').allInnerTexts().catch(() => ''));
  check('the test stopped here', false, error.stack);
}
await browser.close();
removeMadeUp();
stop();
console.log(bad ? `\n${bad} problem(s)` : '\nAll good.');
process.exit(bad ? 1 : 0);
