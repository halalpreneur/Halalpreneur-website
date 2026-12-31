// Tests the ratings: who may rate, when we ask, what MAS decides, "Sort by", and what a cheat can do.
// Run it with: npm run test:ratings   (after npm run setup). It uses only made-up businesses.
import { liveBusinesses } from '../test-data/made-up.mjs';
import { browserTool, load, loadLiveOnes, loadWaitingOnes, logIn, removeMadeUp, send, sendJson, sql, startSite } from './local-site.mjs';

let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
const title = (text) => console.log('\n' + text);

title('The order "Highest rated"');
const { score, checkRating, waitHours } = await load('src/data/rating.ts');
const of = (average, count) => score({ count, sum: average * count });
check('one single 5 does not beat 10 good ones, or 40', of(5, 1) < of(4.5, 10) && of(5, 1) < of(4.2, 40), [of(5, 1), of(4.5, 10)]);
check('three 5s do not beat 40 with 4.7', of(5, 3) < of(4.7, 40));
check('but many better ones do win', of(4.9, 20) > of(4.5, 40));
check('a new business comes before a badly rated one', score({ count: 0, sum: 0 }) > of(2.5, 8));
for (const [words, ok] of [['Came on time, 10 of 10', true], ['Call 98765 43210', false], ['write a@b.com', false], ['see www.shop.com', false], ['x'.repeat(121), false], ['بہت اچھا', true]])
  check(`words “${words.slice(0, 24)}”: ${ok ? 'fine' : 'stopped'}`, !checkRating({ stars: 5, words }).problem === ok);

removeMadeUp();
const { site, stop } = await startSite(4342);
const cookie = await logIn(site);
await loadLiveOnes(site, cookie);
const refs = await loadWaitingOnes(site, cookie);
const code = (slug) => sql('SELECT code FROM rate_links JOIN live_businesses USING (business_id) WHERE slug = ?', slug)[0].code;
const live = (slug) => sql('SELECT rating_count AS count, rating_sum AS sum, ratings FROM live_businesses WHERE slug = ?', slug)[0];
const refOf = (slug) => sql('SELECT ref FROM businesses WHERE slug = ?', slug)[0].ref;
const page = async (path) => (await fetch(site + path)).text();
const decide = (id, action, login = cookie) => send(site, '/admin/ratings/do', { id: String(id), action }, login);

title('A cheat who skips the pages');
const good = () => ({ slug: 'noor-threads', ticket: crypto.randomUUID(), stars: 5, words: 'Nice', seconds: 60 });
const count = () => sql('SELECT COUNT(*) AS n FROM ratings WHERE stars IS NOT NULL')[0].n;
const start = count();
const tryIt = async (name, data, status, more) => {
  const answer = await sendJson(site, '/api/rate', data, more);
  check(`${name}: ${status}`, answer.status === status && count() === start, [answer.status, await answer.text()]);
};
await tryIt('never tapped order', good(), 403);
const fast = good();
await sendJson(site, '/api/order', fast);
await tryIt('rates in the same minute as the order tap', fast, 403);
sql("UPDATE ratings SET started_at = datetime('now', ?) WHERE ticket = ?", `-${waitHours - 1} hours`, fast.ticket);
await sendJson(site, '/api/order', fast);
await tryIt('one hour too early', fast, 403);
await tryIt('uses the ticket for another business', { ...fast, slug: 'glow-ritual' }, 403);
await tryIt('invents a rating link', { ...good(), code: 'abcdef012345' }, 404);
await tryIt('a link that is not a link', { ...good(), code: "x' OR 1=1" }, 400);
for (const stars of [0, 6, 4.5, -1, 'x', null]) await tryIt(`${stars} stars`, { ...good(), stars }, 400);
await tryIt('a phone number in the words', { ...good(), words: 'Call 98765 43210' }, 400);
await tryIt('the trap field', { ...good(), code: code('noor-threads'), 'leave-empty': 'x' }, 400);
await tryIt('faster than a person', { ...good(), code: code('noor-threads'), seconds: 1 }, 400);
await tryIt('from another website', { ...good(), code: code('noor-threads') }, 403, { origin: 'https://bad.example' });
await tryIt('no ticket', { ...good(), code: code('noor-threads'), ticket: '' }, 400);
const idea = { ...good(), slug: 'dastarkhwan-at-home' };
await sendJson(site, '/api/order', idea);
check('an idea has nothing to rate: the tap is not saved', !sql('SELECT 1 FROM ratings WHERE ticket = ?', idea.ticket).length);
const robot = [];
for (let i = 0; i < 12; i++) robot.push((await sendJson(site, '/api/rate', { ...good(), seconds: 1 }, { 'cf-connecting-ip': 'one-robot' })).status);
check('more than 10 in a minute are stopped', robot.at(-1) === 429, robot);

title('After 12 hours, and with the link of the founder');
sql("UPDATE ratings SET started_at = datetime('now', ?) WHERE ticket = ?", `-${waitHours} hours`, fast.ticket);
const both = await Promise.all([1, 2, 3].map(() => sendJson(site, '/api/rate', { ...fast, words: 'SECRET-WAITING <b>x</b>' }).then((r) => r.status)));
check('three at the same moment: only one counts', both.filter((s) => s === 200).length === 1 && both.filter((s) => s === 409).length === 2 && count() === start + 1, both);
const before = live('noor-threads');
check('nothing shows before MAS approves', !(await page('/b/noor-threads')).includes('SECRET-WAITING') && before.count === 13, before);
const byLink = { ...good(), code: code('glow-ritual'), slug: 'noor-threads' };
check('the link rates its own business, whatever the form says', (await sendJson(site, '/api/rate', byLink)).status === 200 && sql('SELECT l.slug FROM ratings JOIN live_businesses l USING (business_id) WHERE ticket = ?', byLink.ticket)[0].slug === 'glow-ritual');
check('the same phone with the link again: no', (await sendJson(site, '/api/rate', byLink)).status === 409);

title('MAS decides');
const rating = sql('SELECT * FROM ratings WHERE ticket = ?', fast.ticket)[0];
check('a stranger can’t approve', (await decide(rating.id, 'show', '')).status === 401 && live('noor-threads').count === 13);
await decide(rating.id, 'show');
let text = await page('/b/noor-threads');
check('shown: count, average and words, and code in the words does not run', live('noor-threads').count === 14 && text.includes('SECRET-WAITING &lt;b&gt;') && text.includes('from 14 ratings'), live('noor-threads'));
check('the page shows no ticket and no time', !text.includes(rating.ticket) && !text.includes(rating.rated_at));
await decide(rating.id, 'stars');
check('only the stars: the words are gone for ever', live('noor-threads').count === 14 && !(await page('/b/noor-threads')).includes('SECRET-WAITING') && sql('SELECT words FROM ratings WHERE id = ?', rating.id)[0].words === '');
await decide(rating.id, 'hide');
check('not shown: the count goes back', live('noor-threads').count === 13);
check('and this phone still can’t rate again', (await sendJson(site, '/api/rate', fast)).status === 409);
const crumbs = refOf('crumbs-by-sana');
const was = live('crumbs-by-sana');
await send(site, '/admin/do', { ref: crumbs, action: 'remove' }, cookie);
await send(site, '/admin/do', { ref: crumbs, action: 'approve', ...Object.fromEntries(['photos', 'links', 'prices', 'number', 'halal', 'money'].map((k) => [`ok-${k}`, 'yes'])) }, cookie);
check('a founder who leaves and comes back keeps every rating, also the bad ones', JSON.stringify(live('crumbs-by-sana')) === JSON.stringify(was) && was.count === 41, [was, live('crumbs-by-sana')]);
sql("UPDATE live_businesses SET checked_on = '2026-12-15', live_since = '2026-12-15' WHERE slug = 'crumbs-by-sana'");
const oldCode = code('glow-ritual');
check('the message to the founder has the rating link', (await (await fetch(`${site}/admin/${refOf('glow-ritual')}`, { headers: { cookie } })).text()).replaceAll('%2F', '/').split(`/rate/${oldCode}`).length >= 4);
await send(site, '/admin/do', { ref: refOf('glow-ritual'), action: 'rate-link' }, cookie);
check('a new link: the old one stops at once', code('glow-ritual') !== oldCode && (await fetch(`${site}/rate/${oldCode}`, { headers: { 'sec-fetch-mode': 'navigate' } })).status === 404 && (await sendJson(site, '/api/rate', { ...good(), code: oldCode })).status === 404);
await send(site, '/admin/do', { ref: refs[4], action: 'remove' }, cookie);
await send(site, '/admin/do', { ref: refs[4], action: 'delete', sure: 'yes' }, cookie);
check('delete for ever works with ratings and a link', !sql('SELECT 1 FROM businesses WHERE ref = ?', refs[4]).length);

title('A customer on a phone');
const browser = await browserTool().launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
context.setDefaultTimeout(8000);
await context.route('https://wa.me/**', (route) => route.fulfill({ body: 'WhatsApp' }));
const errors = [];
const tab = await context.newPage();
tab.on('pageerror', (e) => errors.push(e.message));
/** Pretends that some hours went by, on the phone and on the server. */
const hoursLater = async (hours) => {
  await tab.evaluate((h) => { const all = JSON.parse(localStorage.getItem('orders')); for (const o of Object.values(all)) { o.at -= h * 3600000; if (o.later) o.later -= h * 3600000; } localStorage.setItem('orders', JSON.stringify(all)); }, hours);
  const mine = Object.values(await tab.evaluate(() => JSON.parse(localStorage.getItem('orders')))).map((o) => o.ticket);
  for (const ticket of mine) sql("UPDATE ratings SET started_at = datetime(started_at, ?) WHERE ticket = ?", `-${hours} hours`, ticket);
};
const asks = () => tab.locator('#rate-ask').isVisible();
const comeBack = () => tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
try {
  await tab.goto(`${site}/b/crumbs-by-sana`);
  check('stars and number on the page', (await tab.locator('.panel .rated').innerText()).includes('4.7 from 41 ratings') && (await tab.locator('.said li').count()) === 5, await tab.locator('.panel .rated').innerText());
  check('nobody is asked without an order', !(await asks()) && (await tab.locator('#after-order').isHidden()));
  const [whatsapp] = await Promise.all([context.waitForEvent('page'), tab.locator('#order [data-order]').tap()]);
  await tab.waitForFunction(() => JSON.parse(localStorage.getItem('orders') ?? '{}')['crumbs-by-sana']?.known);
  await whatsapp.close();
  await comeBack();
  check('back after one minute: no question, only when to come back', !(await asks()) && (await tab.locator('#after-order').isVisible()));
  check('the ticket is not the visit number', await tab.evaluate(() => JSON.parse(localStorage.getItem('orders'))['crumbs-by-sana'].ticket !== JSON.parse(localStorage.getItem('visit')).id));
  await hoursLater(13);
  await comeBack();
  check('the same open tab, next day: now it asks', (await asks()) && (await tab.locator('#rate-ask-title').innerText()) === 'How was Crumbs by Sana?');
  await tab.goto(site);
  check('Home asks too', await asks());
  check('first only the stars, so the page stays short', !(await tab.locator('#rate-ask [name=words]').isVisible()) && (await tab.locator('#rate-ask').boundingBox()).height < 330);
  await tab.tap('text=Not now');
  await tab.reload();
  check('“Not now”: it does not ask again today', !(await asks()));
  await hoursLater(73);
  await tab.goto(`${site}/explore`);
  check('but after 3 days, once more', await asks());
  check('nothing is wider than the phone', await tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await tab.locator('.pick-stars label').nth(3).tap();
  await tab.fill('#rate-ask [name=words]', 'Call me 98765 43210');
  await tab.waitForTimeout(3100);
  await tab.tap('text=Send my rating');
  await tab.locator('#rate-ask .problem', { hasText: 'phone number' }).waitFor();
  await tab.fill('#rate-ask [name=words]', 'Came on time');
  await tab.tap('text=Send my rating');
  await tab.locator('#rate-ask .sent').waitFor();
  check('MAS gets it', sql("SELECT * FROM ratings WHERE words = 'Came on time' AND stars = 4 AND status = 'waiting' AND came_by = 'order'").length === 1);
  await tab.reload();
  check('it never asks about this one again', !(await asks()));
  await tab.goto(`${site}/rate/${code('crumbs-by-sana')}`);
  check('the founder’s link knows that this phone rated already', await tab.locator('#rated-already').isVisible() && await tab.locator('.rate-form').isHidden());

  await tab.goto(`${site}/rate/${code('lakdi-studio')}`);
  await tab.locator('.pick-stars label').nth(4).tap();
  await tab.waitForTimeout(3100);
  await tab.tap('text=Send my rating');
  await tab.locator('.sent').waitFor();
  check('the founder’s link works without the order button', sql("SELECT 1 FROM ratings WHERE came_by = 'link' AND stars = 5 AND words = '' AND status = 'waiting' AND ticket NOT LIKE 'made-up%'").length === 1);

  await tab.goto(`${site}/b/glow-ritual`);
  const [other] = await Promise.all([context.waitForEvent('page'), tab.locator('#order [data-order]').tap()]);
  await other.close();
  await tab.waitForFunction(() => JSON.parse(localStorage.getItem('orders'))['glow-ritual']?.known);
  await hoursLater(20);
  await tab.reload();
  await tab.tap('text=I did not order');
  await hoursLater(200);
  await tab.reload();
  check('“I did not order”: never again', !(await asks()));

  title('Sort by');
  const names = () => tab.locator('#results [data-find]:visible h3').allTextContents();
  await tab.goto(`${site}/explore`);
  const best = await names();
  await tab.selectOption('#sort-by', 'rating');
  const rated = await names();
  check('highest rated: 41 good ones first, the single 5 comes later', rated[0] === 'Crumbs by Sana' && rated.indexOf('Resin Rang') > rated.indexOf('Noor Threads') && rated.at(-1) === 'Tohfa Box' && rated.length === best.length, rated);
  check('the address keeps it', new URL(tab.url()).search === '?sort=rating');
  await tab.reload();
  check('and a reload too', (await names()).join() === rated.join());
  await tab.selectOption('#sort-by', 'newest');
  const days = (await names()).map((name) => liveBusinesses.find((b) => b.name === name).day);
  check('newest', days.join() === [...days].sort().reverse().join(), days);
  await tab.selectOption('#sort-by', 'price');
  const prices = await tab.locator('#results [data-find]:visible').evaluateAll((all) => all.map((a) => JSON.parse(a.dataset.find).price));
  const known = prices.filter((p) => p !== null);
  check('lowest price, and no price comes last', known.length > 5 && known.join() === [...known].sort((a, b) => a - b).join() && prices.slice(known.length).every((p) => p === null), prices);
  await tab.selectOption('#sort-by', '');
  check('best match brings the old order back', (await names()).join() === best.join() && new URL(tab.url()).search === '');
  await tab.goto(`${site}/explore?q=gift&city=Indore&sort=price`);
  check('sorting never brings in a business that does not fit', (await names()).length > 1 && (await names()).every((n) => ['Resin Rang', 'Lakdi Studio', 'Tohfa Box'].includes(n)), await names());
  await tab.goto(`${site}/explore`);
  check('labels: stars with the number, or “New”', (await tab.locator('a[href="/b/crumbs-by-sana"] .rated').first().innerText()).replace(/\s+/g, ' ').startsWith('4.7 (41') && (await tab.locator('a[href="/b/safar-trails"] .rated').first().innerText()) === 'New');
} catch (error) {
  check('the test stopped here', false, error.message);
}
check('no errors in the browser', !errors.length, errors);
await browser.close();
removeMadeUp();
stop();
console.log(bad ? `\n${bad} problem(s).` : '\nAll good.');
process.exit(bad ? 1 : 0);
