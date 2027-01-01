// The bazaar: the switch and the dates, who sees what, joining with one tap, members' extra and what a cheat could try.
// Run it with: npm run test:bazaar   (after npm run setup)
import { bazaarShops } from '../test-data/made-up.mjs';
import { browserTool, dayFrom, loadBazaar, loadLiveOnes, logIn, removeMadeUp, send, sendJson, sql, startSite } from './local-site.mjs';

let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
const title = (text) => console.log('\n' + text);

removeMadeUp();
const { site, stop } = await startSite(4346);
const browser = await browserTool().launch();
try {
  const cookie = await logIn(site);
  await loadLiveOnes(site, cookie);
  const get = async (path, headers = {}) => {
    const a = await fetch(site + path, { redirect: 'manual', headers: { 'sec-fetch-mode': 'navigate', ...headers } });
    return { status: a.status, text: await a.text() };
  };
  const codeOf = (slug) => sql('SELECT more_code FROM businesses b JOIN live_businesses l ON l.business_id = b.id WHERE l.slug = ?', slug)[0].more_code;
  const idOf = (slug) => sql('SELECT business_id AS id FROM live_businesses WHERE slug = ?', slug)[0].id;
  const row = (slug) => sql('SELECT * FROM bazaar_shops WHERE business_id = ?', idOf(slug))[0];
  const admin = (fields) => send(site, '/admin/bazaar/do', fields, cookie);

  title('Switched off');
  check('no bazaar page without a bazaar', (await get('/bazaar')).text.includes('No bazaar right now'));
  check('nothing about it on Home or in the sitemap', !(await get('/')).text.includes('href="/bazaar"') && !(await get('/sitemap.xml')).text.includes('/bazaar'));
  check('a stranger can’t open it in admin', !(await get('/admin/bazaar')).text.includes('Which season'));
  const dates = { action: 'save', kind: 'ramadan', opens: dayFrom(10), starts: dayFrom(17), big_day: dayFrom(47), title: '', line: '' };
  check('a stranger can’t save dates', (await send(site, '/admin/bazaar/do', dates)).status === 401 && !sql('SELECT 1 FROM bazaars').length);
  await admin({ ...dates, big_day: dayFrom(-1), opens: dayFrom(-20), starts: '' });
  await admin({ ...dates, big_day: dayFrom(2) });
  check('dates in the wrong order or in the past are refused', !sql('SELECT 1 FROM bazaars').length);
  await admin(dates);
  check('saved, and still off', sql('SELECT is_on FROM bazaars')[0]?.is_on === 0 && (await get('/bazaar')).text.includes('No bazaar right now'));

  title('Opens soon');
  await admin({ action: 'on' });
  let page = (await get('/bazaar')).text;
  check('a kind “opens soon” page with the stalls', page.includes('Opens on') && page.includes('The stalls we are setting up') && !page.includes('Walk through the stalls'));
  check('Home and the sitemap lead there', (await get('/')).text.includes('href="/bazaar"') && (await get('/sitemap.xml')).text.includes('/bazaar'));

  title('A founder joins');
  const post = async (slug, more = {}) => (await sendJson(site, '/api/bazaar', { code: codeOf(slug), last_day: dayFrom(40), aisle: 'gifts', offer: '', member_offer: '', ...more })).status;
  check('the private page offers to join, with a day filled in', (await get(`/my/${codeOf('tohfa-box')}`)).text.includes('Join the bazaar'));
  check('one tap joins', (await post('tohfa-box')) === 200 && row('tohfa-box')?.waiting === 0);
  check('a wrong code can’t join', (await sendJson(site, '/api/bazaar', { code: 'a'.repeat(24), last_day: dayFrom(40) })).status === 404);
  check('a last day on Eid or later is refused', (await post('crumbs-by-sana', { last_day: dayFrom(47) })) === 400 && !row('crumbs-by-sana'));
  check('a last day that is gone is refused', (await post('crumbs-by-sana', { last_day: dayFrom(-2) })) === 400);
  for (const offer of ['Call 9876543210', 'Order on example.com', 'A bottle of wine free'])
    check(`refused offer: ${offer}`, (await post('crumbs-by-sana', { offer })) === 400);
  check('an idea, which nobody can order, can’t join', (await post('dastarkhwan-at-home')) === 400);
  await post('tohfa-box', { offer: 'Newoffer for everyone', member_offer: 'Newextra for members' });
  check('new words wait', row('tohfa-box').waiting === 1 && row('tohfa-box').offer === '');

  title('Open');
  await admin({ ...dates, opens: dayFrom(0) });
  page = (await get('/bazaar')).text;
  check('the shop is in the bazaar with its last day', page.includes('Tohfa Box') && page.includes('Until when can I order?') && page.includes('Order by'));
  check('words that MAS did not see are nowhere', !page.includes('Newoffer') && !page.includes('Newextra') && !(await get('/b/tohfa-box')).text.includes('Newoffer'));
  check('no private number or email', !/private_|\+9190000/.test(page));
  await admin({ action: 'yes', id: String(idOf('tohfa-box')), seen: 'an old time' });
  check('a yes for words that changed since does nothing', row('tohfa-box').offer === '');
  await admin({ action: 'yes', id: String(idOf('tohfa-box')), seen: row('tohfa-box').changed_at });
  page = (await get('/bazaar')).text;
  check('after the yes they show', page.includes('Newoffer') && page.includes('Newextra'));
  await post('tohfa-box', { offer: 'Newoffer for everyone', member_offer: 'Other extra' });
  check('a change hides only the changed words', row('tohfa-box').offer === 'Newoffer for everyone' && row('tohfa-box').member_offer === '');
  await post('tohfa-box', { offer: '', member_offer: '' });
  check('empty words go at once', row('tohfa-box').offer === '' && row('tohfa-box').waiting === 0);

  title('The moon moves Eid');
  await admin({ ...dates, opens: dayFrom(0), starts: dayFrom(7), big_day: dayFrom(30) });
  check('the round stays, and no shop shows a day after Eid', sql('SELECT COUNT(*) AS n FROM bazaars')[0].n === 1 && row('tohfa-box').last_day === dayFrom(40)
    && (await get('/b/tohfa-box')).text.includes(new Date(`${dayFrom(29)}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' })));

  title('A customer on a phone');
  loadBazaar();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const phone = await context.newPage();
  const errors = [];
  phone.on('pageerror', (e) => errors.push(e.message));
  phone.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await phone.goto(`${site}/bazaar`);
  const closed = bazaarShops.filter((s) => s.last > 38).length;
  check('every joined shop has a stall, the closed ones last', (await phone.locator('.stall').count()) === bazaarShops.length
    && (await phone.locator('.stall.closed').count()) === closed && (await phone.locator('.stall').last().getAttribute('class')).includes('closed'));
  check('nothing is wider than the phone', await phone.evaluate(() => document.documentElement.scrollWidth <= 390));
  await phone.locator('[data-aisle="dates"]').click();
  check('a stall can be chosen, and the address keeps it', (await phone.locator('.stall:visible').count()) === 1 && phone.url().endsWith('?stall=dates'));
  await phone.locator('#bz-picture').waitFor({ state: 'visible' });
  check('the phone draws the Story picture', await phone.locator('#bz-picture').evaluate((i) => i.naturalWidth === 1080 && i.naturalHeight === 1920));

  await phone.goto(`${site}/b/tohfa-box`);
  const wa = async () => decodeURIComponent(await phone.locator('.order [data-order]').getAttribute('href'));
  check('the shop page says until when, and the message asks if it arrives before Eid', (await phone.locator('.bazaar-box').innerText()).includes('Order by') && (await wa()).includes('before Eid.'));
  check('without a card there is no member number in it', !(await wa()).includes('ummah member') && (await phone.locator('[data-no-card]').isVisible()));
  await phone.evaluate(() => localStorage.setItem('member', JSON.stringify({ number: 27, name: 'Made Up', city: 'Indore', year: 2027 })));
  await phone.reload();
  await phone.locator('[data-perk-title]', { hasText: 'no. 27' }).waitFor();
  check('a member sees the extra, and the number goes into the message', (await wa()).includes('I am ummah member no. 27') && !(await phone.locator('[data-no-card]').isVisible()));
  await phone.locator('#my-city').fill('Pune');
  const product = decodeURIComponent((await phone.locator('#products [data-order]').first().getAttribute('href')) ?? '');
  check('“Order this” has both lines, and the city stays last', product.includes('before Eid.') && product.includes('member no. 27') && product.endsWith('City: Pune'), product);

  await phone.goto(`${site}/b/tohfa-box/kit`);
  await phone.locator('[data-picture="bazaar"] img').waitFor({ state: 'visible' });
  check('the shop has its own bazaar Story picture', await phone.locator('[data-picture="bazaar"] img').evaluate((i) => i.naturalWidth === 1080));
  await phone.goto(`${site}/my/${codeOf('safar-trails')}`);
  await phone.getByRole('button', { name: 'Join the bazaar' }).click();
  await phone.getByText('Done. JazakAllahu khairan.').waitFor();
  check('joining with one real tap works', !!row('safar-trails'));
  await phone.getByRole('button', { name: 'Leave the bazaar' }).click();
  await phone.getByText('You left the bazaar').waitFor();
  check('and leaving works', !row('safar-trails'));
  check('no errors on the phone', !errors.length, errors);

  title('It closes by itself, and the next season uses it again');
  sql('UPDATE bazaars SET opens = ?, starts = ?, big_day = ?', dayFrom(-40), dayFrom(-30), dayFrom(-1));
  page = (await get('/bazaar')).text;
  check('after Eid: closed, with no offers', page.includes('Eid Mubarak') && !page.includes('Order by') && !(await get('/b/tohfa-box')).text.includes('Order by'));
  check('Home does not advertise it any more', !(await get('/')).text.includes('href="/bazaar"'));
  check('a founder can’t join a closed bazaar', (await post('tohfa-box')) === 400);
  await admin({ action: 'save', kind: 'wedding', opens: dayFrom(0), starts: '', big_day: dayFrom(90), title: '', line: '' });
  check('the new season is off until MAS switches it on', (await get('/bazaar')).text.includes('No bazaar right now'));
  await admin({ action: 'on' });
  check('a new season starts empty, and old joins stay with the old one', sql('SELECT COUNT(*) AS n FROM bazaars')[0].n === 2 && (await get('/bazaar')).text.includes('Wedding Season Bazaar')
    && !(await get('/bazaar')).text.includes('Tohfa Box'));

  title('A shop that goes');
  loadBazaar();
  const id = idOf('tohfa-box');
  await send(site, '/admin/do', { ref: sql('SELECT ref FROM businesses WHERE id = ?', id)[0].ref, action: 'remove' }, cookie);
  check('a removed shop leaves the bazaar at once', !(await get('/bazaar')).text.includes('Tohfa Box'));
} finally {
  await browser.close();
  removeMadeUp();
  stop();
}
console.log(bad ? `\n${bad} problem(s).` : '\nThe bazaar works.');
process.exit(bad ? 1 : 0);
