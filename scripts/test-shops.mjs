// Tests everything that brings more shops: Home in the first weeks, the founder kit, "I know a good shop", and "Add more" in admin.
// Run it with: npm run test:shops   (after npm run setup). It uses only made-up businesses.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { approve, approveLiveOne, browserTool, load, loadMore, loadTips, loadWaitingOnes, logIn, removeMadeUp, send, sendJson, sendLiveOnes, sql, startSite } from './local-site.mjs';
const need = createRequire(import.meta.url);
const jsQR = need('jsqr').default ?? need('jsqr');
const { readInstagram, checkTip } = await load('src/data/tips.ts');

let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
const title = (text) => console.log('\n' + text);

title('The Instagram name');
for (const [typed, wanted] of [['@Good.Shop', 'good.shop'], ['good_shop', 'good_shop'], ['https://www.instagram.com/good.shop/?igsh=abc', 'good.shop'], ['instagram.com/good.shop', 'good.shop'], ['https://bad.example/good.shop', ''], ['https://www.instagram.com/p/abc123/', ''], ['98765 43210', ''], ['"><script>', ''], ['', '']])
  check(`“${typed}”`, (readInstagram(typed) || '') === wanted, readInstagram(typed));
check('a phone number is not taken', !checkTip({ shop: 'Shop 98765 43210', city: 'Pune', instagram: 'good.shop' }).tip);

removeMadeUp();
const { site, stop } = await startSite(4341);
const cookie = await logIn(site);
const browser = await browserTool().launch();
const phone = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
phone.setDefaultTimeout(15_000);
await phone.addInitScript(() => {
  navigator.canShare = () => true;
  navigator.share = async (what) => void (window.shared = { text: what.text, files: what.files?.map((f) => [f.name, f.type, f.size]) });
});
const tab = await phone.newPage();
const errors = [];
tab.on('pageerror', (e) => errors.push(e.message));
/** Waits until something is true in the database: a tap in admin needs a moment. */
async function until(right) {
  for (let i = 0; i < 50 && !right(); i++) await new Promise((done) => setTimeout(done, 100));
  return right();
}
const narrow = () => tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const get = (path, login = '') => fetch(site + path, { headers: { cookie: login } }).then((r) => r.text());

try {
  title('Home: founders first, until 10 businesses are live');
  const refs = await sendLiveOnes(site);
  let home = await get('/');
  check('0 live: be one of the first 50, and no number that is not true', home.includes('Be one of the first 50') && home.includes('No match is lit yet') && !home.includes('class="lit"') && !home.includes('Ummah in numbers'));
  for (const [i, ref] of refs.entries()) {
    await approveLiveOne(site, cookie, ref, i);
    const live = i + 1;
    if (![1, 4, 5, 9, 10].includes(live)) continue;
    home = await get('/');
    const first = home.includes('Be one of the first 50');
    const lit = home.match(/class="lit"/g)?.length ?? 0;
    if (live < 10) check(`${live} live: founders first, ${live} matches lit`, first && lit === live && home.includes(`${live} of 50`), [first, lit]);
    else check('10 live: Home changes by itself, customers first', !first && home.indexOf('What do you need?') < home.indexOf('class="labels') && home.indexOf('class="labels') < home.indexOf('Do you sell something?'));
    const about = await get('/about');
    check(`${live} live: the numbers ${live >= 5 ? 'show' : 'do not show'}`, home.includes('class="tally"') === live >= 5 && about.includes('Ummah in numbers') === live >= 5);
    check(`${live} live: one title on the page`, home.match(/<h1/g).length === 1);
  }
  const places = sql('SELECT place_no FROM live_businesses ORDER BY place_no').map((b) => b.place_no);
  check('each business has its own place, 1 to 11', places.join() === Array.from({ length: 11 }, (_, i) => i + 1).join(), places);
  await send(site, '/admin/do', { ref: refs[0], action: 'remove' }, cookie);
  await approve(site, cookie, refs[0]);
  check('taken out and back: the same place', sql("SELECT place_no FROM live_businesses WHERE slug = 'crumbs-by-sana'")[0].place_no === 1);
  await approveLiveOne(site, cookie, refs[0], 0);

  title('The founder kit');
  await tab.goto(`${site}/b/crumbs-by-sana/kit`);
  await tab.waitForFunction(() => [...document.querySelectorAll('[data-picture] img')].every((image) => image.src.startsWith('data:')));
  check('not wider than a small phone', await narrow());
  const folder = process.env.SHOTS;
  if (folder) mkdirSync(folder, { recursive: true });
  // Reads the QR codes like a phone camera does: small, and a part of the picture at a time
  const picture = (key, width, part = [0, 0, 1, 1]) => tab.evaluate(async ([key, width, [x, y, w, h]]) => {
    const image = document.querySelector(`[data-picture=${key}] img`);
    await image.decode();
    const size = [image.naturalWidth, image.naturalHeight];
    const c = Object.assign(document.createElement('canvas'), { width, height: Math.round((width * size[1] * h) / (size[0] * w)) });
    const p = c.getContext('2d');
    p.drawImage(image, x * size[0], y * size[1], w * size[0], h * size[1], 0, 0, c.width, c.height);
    return { size, width: c.width, height: c.height, data: [...p.getImageData(0, 0, c.width, c.height).data] };
  }, [key, width, part]);
  const read = ({ data, width, height }) => jsQR(new Uint8ClampedArray(data), width, height)?.data;
  const link = `${site}/b/crumbs-by-sana?from=qr`;
  const story = await picture('story', 50);
  check('the Story picture has the size of a Story', story.size.join() === '1080,1920', story.size);
  for (const [value, colour] of await tab.locator('.inks input').evaluateAll((all) => all.map((box) => [box.value, box.value]))) {
    const old = await tab.locator('[data-picture=badge] img').getAttribute('src');
    const now = await tab.locator(`.inks input[value="${value}"]`).isChecked();
    await tab.locator(`.inks input[value="${value}"]`).check({ force: true });
    if (!now) await tab.waitForFunction((old) => document.querySelector('[data-picture=badge] img').src !== old, old);
    const poster = read(await picture('poster', 500));
    const label = read(await picture('labels', 500, [0, 0, 0.5, 0.27]));
    check(`colour ${colour}: the poster and the parcel label scan to the page`, poster === link && label === link, [poster, label]);
  }
  await tab.locator('[data-picture=story] [data-share-picture]').tap();
  const shared = await tab.evaluate(() => window.shared);
  check('“Share” gives the picture and the link', shared?.files[0][1] === 'image/jpeg' && shared.files[0][2] < 1_500_000 && shared.text.includes('/b/crumbs-by-sana'), shared);
  await tab.locator('[data-copy=url], [data-copy]').first().tap();
  check('“Copy my link”', (await tab.evaluate(() => navigator.clipboard.readText())).includes('/b/crumbs-by-sana'));
  await tab.goto(link);
  for (let i = 0; i < 30 && !sql("SELECT 1 FROM events WHERE kind = 'scan'").length; i++) await tab.waitForTimeout(100);
  check('a scan is counted for this business, once', sql("SELECT l.slug FROM events JOIN live_businesses l USING (business_id) WHERE kind = 'scan'").map((e) => e.slug).join() === 'crumbs-by-sana');
  check('a business that is not live has no kit', (await fetch(site + '/b/rukhsars-tiffin/kit')).status === 404);

  title('I know a good shop');
  await tab.goto(site + '/suggest');
  check('not wider than a small phone', await narrow());
  await tab.waitForTimeout(3200);
  await tab.locator('#tip button').tap();
  const wrong = () => tab.locator('[data-q=shop] .error').textContent();
  check('empty: a clear message', (await wrong()).length > 5, await wrong());
  await tab.fill('#shop', 'Test Example Bakery');
  await tab.fill('#city', 'bangalore');
  await tab.fill('#instagram', 'https://www.instagram.com/Test.Bakery.Example/?igsh=x');
  await tab.locator('#tip button').tap();
  await tab.locator('#tip-thanks').waitFor();
  const [tip] = sql("SELECT * FROM shop_tips WHERE instagram = 'test.bakery.example'");
  check('saved for MAS', tip?.shop === 'Test Example Bakery' && tip.city === 'Bengaluru' && tip.status === 'new', tip);
  check('the helper is thanked, and a match is lit', (await tab.locator('#tip-thanks').innerText()).includes('Your first match is lit'));
  check('it is nowhere on the website', !(await get('/')).includes('Test Example Bakery') && !(await get('/explore')).includes('Test Example Bakery') && !(await get('/suggest')).includes('Test Example Bakery'));
  const tell = (data, more) => sendJson(site, '/api/suggest', { shop: 'Test Example Bakery', city: 'Pune', instagram: '@test.bakery.example', ticket: crypto.randomUUID(), seconds: 20, ...data }, more);
  await tell({});
  check('a second person: one shop, two people', sql('SELECT COUNT(*) AS n FROM tip_tickets WHERE tip_id = ?', tip.id)[0].n === 2 && sql("SELECT COUNT(*) AS n FROM shop_tips")[0].n === 1);
  for (const [name, data, more] of [['the trap field', { 'leave-empty': 'x' }], ['in 1 second', { seconds: 1 }], ['no Instagram', { instagram: '' }], ['a link to another website', { instagram: 'https://bad.example/x' }], ['a very long name', { shop: 'x'.repeat(200) }], ['a phone number', { shop: 'Call 98765 43210' }], ['no ticket', { ticket: 'x' }]])
    check(`${name}: stopped`, (await tell({ instagram: '@another.example', ...data }, more)).status === 400);
  check('from another website: stopped', (await tell({}, { origin: 'https://bad.example' })).status === 403);
  check('nothing of this was saved', sql('SELECT COUNT(*) AS n FROM shop_tips')[0].n === 1);

  title('MAS invites the owner');
  const [name, value] = cookie.split(/=(.*)/s);
  const mas = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'], extraHTTPHeaders: { cookie: `${name}=${value}` } });
  mas.setDefaultTimeout(10_000);
  const admin = await mas.newPage();
  admin.on('pageerror', (e) => errors.push(e.message));
  await admin.goto(site + '/admin');
  check('admin says that a shop waits', (await admin.locator('main').innerText()).includes('1 good shop to invite'));
  await admin.goto(site + '/admin/shops');
  await admin.getByRole('button', { name: '1. Copy the message' }).tap();
  const message = await admin.evaluate(() => navigator.clipboard.readText());
  check('the message is ready, with its own link', message.startsWith('Assalamu alaikum') && message.includes('Test Example Bakery') && message.includes(`/list/form?invite=${tip.code}`), message);
  check('the chat button opens Instagram', (await admin.getByRole('link', { name: '2. Open the chat' }).getAttribute('href')) === 'https://ig.me/m/test.bakery.example');
  await admin.getByRole('button', { name: '3. I sent it' }).tap();
  check('“I sent it”', await until(() => sql('SELECT status FROM shop_tips')[0].status === 'invited'));

  title('The owner says yes');
  const owner = await phone.newPage();
  await owner.goto(`${site}/list/form?invite=${tip.code}`);
  check('the form knows the name and the city already', (await owner.inputValue('#name')) === 'Test Example Bakery' && (await owner.inputValue('#city')) === 'Bengaluru', [await owner.inputValue('#name'), await owner.inputValue('#city')]);
  await owner.close();
  const [waiting] = await loadWaitingOnes(site, cookie);
  sql("UPDATE shop_tips SET business_id = (SELECT id FROM businesses WHERE ref = ?)", waiting);
  const mine = await tab.evaluate(() => JSON.parse(localStorage.getItem('tips')).map((t) => t.ticket));
  const news = async (tickets) => (await sendJson(site, '/api/tip-news', { tickets }).then((r) => r.json())).live;
  check('sent, but not live: the helper hears nothing yet', (await news(mine)).length === 0);
  await approve(site, cookie, waiting);
  const heard = await news([...mine, crypto.randomUUID(), "' OR 1=1", 5]);
  check('live: the phone of the helper hears it, nobody else', heard.length === 1 && heard[0].slug === 'rukhsars-tiffin' && (await news([crypto.randomUUID()])).length === 0, heard);
  await tab.goto(site);
  await tab.getByText('You started this').or(tab.getByText('is live')).first().waitFor();
  check('and sees it on Home', (await tab.locator('main').innerText()).includes('Rukhsar'));
  await tell({ shop: 'Noor', instagram: '@halal_preneur1' }).then(async (r) => check('a shop that is live already: says so', !!(await r.json()).already));

  title('“Add more” in admin');
  const rahman = sql("SELECT ref FROM businesses WHERE name = 'Rahman Woodcraft'")[0].ref;
  const live = () => sql("SELECT * FROM live_businesses WHERE slug = 'rahman-woodcraft'")[0];
  const old = JSON.stringify(live());
  await loadMore(site, rahman);
  check('nothing goes live by itself', JSON.stringify(live()) === old);
  await admin.goto(`${site}/admin/${rahman}`);
  check('MAS sees what is new', (await admin.locator('main').innerText()).includes('Book shelf, small'));
  await admin.getByRole('button', { name: 'Approve the change' }).tap();
  await until(() => !sql('SELECT 1 FROM additions').length);
  check('“Approve the change”: on the page, with the photo', live().returns === 'New one if it breaks on the way' && live().products.includes('Book shelf, small') && JSON.parse(live().photos).length === 2, live());
  check('the points that changed leave the box “Checked by Halalpreneur”', !/prices|photos/.test(live().ticked ?? live().checks ?? ''), live());
  await loadMore(site, rahman);
  sql("UPDATE additions SET answers = '{\"about\":\"Second try\"}'");
  const kept = JSON.stringify(live());
  await send(site, '/admin/do', { ref: rahman, action: 'more-drop' }, cookie);
  check('“Do not use”: gone, and the page stays', !sql('SELECT 1 FROM additions').length && JSON.stringify(live()) === kept);
  const code = sql('SELECT more_code FROM businesses WHERE ref = ?', rahman)[0].more_code;
  await send(site, '/admin/do', { ref: rahman, action: 'remove' }, cookie);
  check('a removed business: the link is closed', (await fetch(`${site}/list/more/${code}`)).status === 404);
  await loadTips(site);
  if (folder) { await admin.goto(site + '/admin/shops'); writeFileSync(`${folder}/admin-shops.png`, await admin.screenshot({ fullPage: true })); }
} catch (error) {
  check('the test stopped here', false, error.message);
}
check('no errors on the pages', !errors.length, errors);
await browser.close();
removeMadeUp();
check('all test data is gone', ['shop_tips', 'tip_tickets', 'additions', 'businesses'].every((table) => !sql(`SELECT 1 FROM ${table}`).length));
stop();
console.log(bad ? `\n${bad} problem(s)` : '\nAll good: it is easy to bring a shop, and nothing goes live without MAS.');
process.exit(bad ? 1 : 0);
