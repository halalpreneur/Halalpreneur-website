// "Ask the ummah", the pages for Google and the reel links. It tries what a stranger or the wrong founder could try.
// Run it with: npm run test:asks   (after npm run setup)
import { allTicks, browserTool, loadLiveOnes, logIn, removeMadeUp, send, sendJson, sql, startSite, threeForNikah } from './local-site.mjs';

let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
const title = (text) => console.log('\n' + text);

removeMadeUp();
const { site, stop } = await startSite(4345);
const browser = await browserTool().launch();
try {
  const cookie = await logIn(site);
  await loadLiveOnes(site, cookie);
  const get = async (path, headers = {}) => {
    const a = await fetch(site + path, { redirect: 'manual', headers: { 'sec-fetch-mode': 'navigate', ...headers } });
    return { status: a.status, headers: a.headers, text: await a.text() };
  };
  const admin = (path) => get(path, { cookie });
  const codeOf = (slug) => sql('SELECT more_code FROM businesses b JOIN live_businesses l ON l.business_id = b.id WHERE l.slug = ?', slug)[0].more_code;
  const idOf = (slug) => sql('SELECT business_id AS id FROM live_businesses WHERE slug = ?', slug)[0].id;
  const day = (plus) => new Date(Date.now() + plus * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  title('A customer asks');
  const good = { what: '50 nikah boxes with dates and sweets', city: 'Hyderabad', need_by: day(20), budget: 'under ₹200 each', name: 'Secretname Person', phone: '98765 43210', agree: 'yes', seconds: 30 };
  const ask = async (more = {}) => {
    const a = await sendJson(site, '/api/ask', { ...good, sendId: crypto.randomUUID(), ...more });
    return { status: a.status, ...(await a.json()) };
  };
  for (const [name, more] of [
    ['a phone number in the words', { what: 'boxes please, call 9876543210' }], ['a link in the words', { what: 'boxes like on example.com please' }],
    ['alcohol', { what: '20 bottles of wine for a party' }], ['a loan', { what: 'a loan for my new shop please' }], ['a day that is gone', { need_by: day(-2) }],
    ['no number', { phone: 'abc' }], ['no tick', { agree: '' }], ['a robot in the hidden field', { 'leave-empty': 'x' }], ['sent in one second', { seconds: 1 }],
  ]) {
    const a = await ask(more);
    check(`refused: ${name}`, a.status === 400 && !a.go, a);
  }
  check('nothing of that was saved', sql('SELECT COUNT(*) AS n FROM asks')[0].n === 0);
  check('"alcohol free perfume" and "wine red saree" are fine', !!(await ask({ what: 'alcohol free perfume, 10 bottles', phone: '98765 00001' })).go && !!(await ask({ what: 'a wine red saree for a wedding', phone: '98765 00001' })).go);
  sql('DELETE FROM asks');

  const sendId = crypto.randomUUID();
  const first = await ask({ sendId });
  const again = await ask({ sendId });
  check('saved, and sending twice saves once', first.go?.startsWith('/ask/') && again.go === first.go && sql('SELECT COUNT(*) AS n FROM asks')[0].n === 1, { first, again });
  const code = first.go.split('/')[2];
  const row = () => sql('SELECT * FROM asks WHERE code = ?', code)[0];
  await ask();
  await ask();
  const fourth = await ask();
  check('one number can have 3 open requests, not 4', fourth.status === 429, fourth);
  sql('DELETE FROM asks WHERE code <> ?', code);

  const mine = await get(first.go);
  check('the private link works, and says we are checking', mine.status === 200 && mine.text.includes('We are checking it') && mine.text.includes('nikah boxes'));
  check('it is never kept or put in Google', mine.headers.get('cache-control') === 'no-store' && mine.headers.get('referrer-policy') === 'no-referrer' && mine.text.includes('noindex'));
  check('the number is not on that page', !mine.text.includes('9876543210'));
  check('a wrong link shows nothing', (await get('/ask/' + 'a'.repeat(24))).status === 404);

  title('MAS checks it');
  for (const path of ['/admin/asks', `/admin/asks/${row().ref}`, '/admin/reels']) check(`a stranger can't open ${path}`, !(await get(path)).text.includes('Secretname'));
  const stranger = await send(site, '/admin/asks/do', { ref: row().ref, action: 'delete', sure: 'yes' });
  check('a stranger can’t delete it', stranger.status === 401 && !!row(), stranger.status);
  const list = await admin(`/admin/asks/${row().ref}`);
  check('admin suggests founders who fit, with a reason', list.text.includes('Founders who fit') && list.text.includes('Crumbs by Sana') && list.text.includes('Fits: '), list.status);
  check('a founder sees nothing before the approval', !(await get(`/my/${codeOf('crumbs-by-sana')}`)).text.includes('nikah boxes'));
  await send(site, '/admin/do', {}, cookie);
  await send(site, '/admin/asks/do', [['ref', row().ref], ['action', 'open'], ['what', good.what], ['city', 'Hyderabad'], ['category', 'Food and drinks'], ['shop', String(idOf('crumbs-by-sana'))]], cookie);
  check('approved', row().status === 'open');
  const message = decodeURIComponent((await admin(`/admin/asks/${row().ref}`)).text.match(/wa\.me\/\d+\?text=[^"]*%2Fmy%2F[^"]*/)?.[0] ?? '');
  check('the message for the founder has their private link, and no customer', message.includes(`/my/${codeOf('crumbs-by-sana')}#asks`) && !message.includes('Secretname') && !message.includes('9876543210'), message);

  title('The founders');
  const chosen = await get(`/my/${codeOf('crumbs-by-sana')}`);
  check('the chosen founder sees the request, without name or number', chosen.text.includes('nikah boxes') && !chosen.text.includes('Secretname') && !chosen.text.includes('9876543210'));
  check('another founder does not see it', !(await get(`/my/${codeOf('zaytoon-kitchen')}`)).text.includes('nikah boxes'));
  const reply = async (slug, more) => (await sendJson(site, '/api/answer', { code: codeOf(slug), ask: row().ref, price: '₹180 each', message: 'Ready in 4 days.', ...more })).status;
  check('another founder can’t answer it', (await reply('zaytoon-kitchen')) === 404);
  check('a wrong code can’t answer', (await sendJson(site, '/api/answer', { code: 'b'.repeat(24), ask: row().ref, price: '1' })).status === 404);
  check('no number in an answer', (await reply('crumbs-by-sana', { message: 'Call me 9876501234' })) === 400);
  check('the chosen founder answers', (await reply('crumbs-by-sana')) === 200);
  check('and can change the answer', (await reply('crumbs-by-sana', { price: '₹170 each' })) === 200 && sql('SELECT price FROM ask_answers')[0].price === '₹170 each');
  const answered = await get(first.go);
  check('the customer sees the answer with an order button', answered.text.includes('Crumbs by Sana') && answered.text.includes('₹170 each') && answered.text.includes('data-order="crumbs-by-sana"'));
  check('no public page shows the request', !(await get('/explore')).text.includes('nikah boxes') && !(await get('/b/crumbs-by-sana')).text.includes('nikah boxes with dates'));

  title('It closes by itself');
  sql('UPDATE asks SET ends = ?', day(-1));
  check('after the date: closed, no order button, no new answer', (await get(first.go)).text.includes('This request is closed') && !(await get(first.go)).text.includes('data-order=') && (await reply('crumbs-by-sana')) === 404);
  check('the founder does not see it any more', !(await get(`/my/${codeOf('crumbs-by-sana')}`)).text.includes('nikah boxes with dates'));
  await fetch(site + '/cdn-cgi/local/scheduled?cron=30+3+*+*+*');
  check('still kept for 30 days', !!row());
  sql('UPDATE asks SET ends = ?', day(-31));
  await fetch(site + '/cdn-cgi/local/scheduled?cron=30+3+*+*+*');
  for (let i = 0; i < 30 && row(); i++) await new Promise((done) => setTimeout(done, 200));
  check('then deleted, with the name, the number and the answers', !row() && sql('SELECT COUNT(*) AS n FROM ask_answers')[0].n === 0);
  const other = await ask();
  await sendJson(site, '/api/ask', { do: 'delete', code: other.go.split('/')[2] });
  check('the customer can delete it', sql('SELECT COUNT(*) AS n FROM asks')[0].n === 0);

  title('Pages for Google');
  check('2 shops in a city are not enough', !(await get('/sitemap.xml')).text.includes('/find/') && (await get('/find/food-businesses-in-hyderabad')).status === 404);
  const putBack = threeForNikah();
  const sitemap = (await get('/sitemap.xml')).text;
  const finds = [...sitemap.matchAll(/\/find\/[a-z0-9-]+/g)].map((m) => m[0]);
  check('the sitemap lists some', finds.length > 0, finds);
  for (const path of finds) {
    const page = await get(path);
    const data = JSON.parse(page.text.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1] ?? '{}');
    check(`${path}: at least 3 shops, and Google can read them`, page.status === 200 && data.itemListElement?.length >= 3, data);
  }
  check('no empty page', (await get('/find/cakes-in-delhi')).status === 404 && (await get('/find/biryani-in-hyderabad')).status === 404);
  const shop = JSON.parse((await get('/b/crumbs-by-sana')).text.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  const [real] = sql("SELECT rating_count, rating_sum, order_to FROM live_businesses WHERE slug = 'crumbs-by-sana'");
  check('the shop data has the real prices and ratings', shop.makesOffer?.some((o) => o.price === 1200 && o.priceCurrency === 'INR') && shop.aggregateRating?.ratingCount === real.rating_count, shop);
  check('and no phone number', !JSON.stringify(shop).includes(real.order_to.replace(/\D/g, '')));

  title('Reel links');
  const made = await send(site, '/admin/reels/do', { action: 'add', name: 'Cake reel', code: 'cake1', target: '/b/crumbs-by-sana' }, cookie);
  check('MAS makes a link', made.headers.get('location')?.includes('done=made'), made.status);
  const away = await send(site, '/admin/reels/do', { action: 'add', name: 'x', code: 'away', target: '//evil.example' }, cookie);
  check('never to another website', away.headers.get('location')?.includes('done=wrong'));
  check('the short link leads there', (await get('/r/cake1')).headers.get('location') === '/b/crumbs-by-sana?reel=cake1');
  check('an unknown one leads Home', (await get('/r/nothing')).headers.get('location') === '/');

  title('On a phone');
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const tab = await context.newPage();
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const events = (kind) => sql('SELECT COUNT(*) AS n FROM events WHERE reel = ? AND kind = ?', 'cake1', kind)[0].n;
  const until = async (ready) => { for (let i = 0; i < 40 && !ready(); i++) await tab.waitForTimeout(100); return ready(); };
  await tab.goto(site + '/r/cake1');
  check('the visit is counted for the reel, and the address is clean', (await until(() => events('page') === 1)) && !tab.url().includes('reel='), tab.url());
  await tab.locator('#order [data-order]').evaluate((a) => { a.removeAttribute('href'); a.click(); });
  check('and so is the order tap', await until(() => events('order') === 1));
  await tab.goto(site + '/ask');
  await tab.getByRole('button', { name: '50 nikah boxes, under 200 rupees each' }).click();
  await tab.fill('#city', 'Bhopal');
  await tab.fill('#name', 'Phone Person');
  await tab.fill('#phone', '91234 56789');
  await tab.check('input[name=agree]');
  await tab.waitForTimeout(8500); // a person needs longer than a robot
  await tab.getByRole('button', { name: 'Send my request' }).click();
  await tab.waitForURL(/\/ask\/[\da-f]{24}$/);
  check('the form leads to the private link', (await tab.locator('h1').textContent()) === 'We are checking it');
  check('the request is counted for the reel', await until(() => events('ask') === 1));
  await tab.goto(site + '/me');
  check('“Me” shows my request', await tab.locator('#asks-list a').isVisible());
  for (const path of ['/', '/ask', finds[0], '/me']) {
    await tab.goto(site + path);
    check(`${path} is not wider than the phone`, await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  check('no errors in the browser', !errors.length, errors);
  await context.addCookies([{ name: cookie.split('=')[0], value: cookie.split('=')[1], domain: 'localhost', path: '/', secure: true }]);
  for (const path of ['/admin', '/admin/reels', '/admin/data']) {
    await tab.goto(site + path);
    const box = await tab.locator('.pick-tabs').boundingBox();
    check(`${path}: the filter buttons are there to tap, on a phone`, box.height >= 44 && box.y < 844, box);
  }
  putBack();
  check('MAS sees the numbers', (await admin('/admin/reels')).text.includes('1 order tap'));
} finally {
  await browser.close();
  removeMadeUp();
  stop();
}
console.log(bad ? `\n${bad} problem(s).` : '\nAll good.');
process.exit(bad ? 1 : 0);
