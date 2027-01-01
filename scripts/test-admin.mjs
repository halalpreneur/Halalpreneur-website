// Proves that nobody can open or use admin without the login, and that every button works for MAS.
// Run it with: npm run test:admin   (after npm run setup). It uses only made-up founders.
import { createHmac } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { adminKey, allTicks, browserTool, load, loadMessages, loadMore, loadTips, loadVisitors, loadWaitingOnes, logIn, removeMadeUp, send, sql, startSite } from './local-site.mjs';

let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
const title = (text) => console.log('\n' + text);

globalThis.testSettings = {};
const [{ isMas }, { cell }, { priceFrom }] = await Promise.all(['src/server/login.ts', 'src/data/csv.ts', 'src/server/businesses.ts'].map(load));

const cookieName = '__Host-hp-admin';
const signed = (until, key) => `${cookieName}=${until}.${createHmac('sha256', key || ' ').update(`admin until ${until}`).digest('hex')}`;
const tomorrow = Date.now() + 86_400_000;

title('Small rules');
for (const [typed, start] of [['=1+1', `"'=`], ['+919876543210', `"'+`], ['-2', `"'-`], ['@SUM(A1)', `"'@`], ['  =1', `"'  =`], ['\t=1', `"'\t`], ['＝1', `"'＝`], ['Cake', '"Cake']])
  check(`CSV cell ${JSON.stringify(typed)}`, cell(typed).startsWith(start), cell(typed));
check('CSV: quotes and commas stay inside one cell', cell('a "b", c') === '"a ""b"", c"');
for (const [price, wanted] of [['₹1,200', 1200], ['₹1.5 lakh', 150000], ['Rs. 500 per kg', 500], ['₹2k', 2000], ['₹650 kg', 650], ['AED 40', 0], ['Ask for price', 0]])
  check(`price "${price}"`, priceFrom([{ price }]) === wanted, priceFrom([{ price }]));
for (const key of [undefined, '', 'short-key', 'x'.repeat(31)]) {
  testSettings.ADMIN_KEY = key;
  const request = new Request('https://x.com/admin', { headers: { cookie: signed(tomorrow, key) } });
  check(`admin key ${key ? `with ${key.length} letters` : JSON.stringify(key)}: closed for everyone`, (await isMas(request)) === false);
}

const { site, stop } = await startSite(4334);
const cookie = await logIn(site);
removeMadeUp();
const refs = await loadWaitingOnes(site, cookie);
await loadMessages(site);
await loadTips(site);
await loadMore(site, refs[4]);
loadVisitors();
const [newOne, , scam, , liveOne] = refs;
const everything = () => JSON.stringify([sql('SELECT * FROM businesses ORDER BY id'), sql('SELECT * FROM live_businesses ORDER BY business_id'), sql('SELECT * FROM admin_notes ORDER BY id'), sql('SELECT * FROM reports ORDER BY id'), sql('SELECT * FROM intro_requests ORDER BY id'), sql('SELECT * FROM contacts ORDER BY member_no'), sql('SELECT * FROM word_links'), sql('SELECT * FROM ratings ORDER BY id'), sql('SELECT * FROM rate_links'), sql('SELECT * FROM shop_tips'), sql('SELECT * FROM additions'), sql('SELECT * FROM news'), sql('SELECT * FROM phones')]);
const row = (ref) => sql('SELECT * FROM businesses WHERE ref = ?', ref)[0];
const liveRow = (ref) => sql('SELECT l.* FROM live_businesses l JOIN businesses b ON b.id = l.business_id WHERE b.ref = ?', ref)[0];

const messageId = (type) => sql(`SELECT id FROM ${type === 'report' ? 'reports' : 'intro_requests'} ORDER BY id DESC LIMIT 1`)[0]?.id;

// ---------- 1. Strangers ----------
title('A stranger: every admin address, with no login and with false logins');
const photo = JSON.parse(row(newOne).photos)[0] + '-big';
// Finds all admin files by itself. A new admin page is tested without changing this list.
const addresses = readdirSync('src/pages/admin', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) =>
  `${f.parentPath}/${f.name}`.replace('src/pages', '').replace(/\.(astro|ts)$/, '').replace(/\/index$/, '').replace('[ref]', newOne).replace('[...name]', photo));
addresses.push(`/admin?open=${newOne}`, '/admin?show=all', '/admin?q=Rukhsar', '/admin/', '//admin', '/%61dmin', '/ADMIN', `/admin/./${newOne}`, `//admin/${newOne}`, `/admin/${newOne}/`, '/admin.html', '/admin/index.html', '/live_businesses');
console.log('      ' + addresses.map((a) => a.replace(photo, '<photo>')).join('  '));

const day = 86_400_000;
const key = adminKey();
const falseLogins = {
  'no login': '',
  'an empty cookie': `${cookieName}=`,
  'an invented cookie': `${cookieName}=${tomorrow}.${'a'.repeat(64)}`,
  'a cookie made with another key': signed(tomorrow, 'x'.repeat(48)),
  'a login that is over': signed(Date.now() - 1000, key),
  'an old login with a new date': `${cookieName}=${tomorrow}.${signed(Date.now() - day, key).split('.')[1]}`,
  'the key itself as cookie': `${cookieName}=${key}`,
};
const secrets = ['Rukhsar', 'Bilal', '900101', '900105', 'rukhsar@example.com', '₹50,000', 'one box to test', 'Double Money', 'haroon@example.com', 'did not answer for one week', '900501', 'fatima@example.com', 'Maryam Siddiqui', 'halal gym', 'Best best best shop', 'Example Attar', 'Three generations of wood work'];
const actions = ['approve', 'fix', 'reject', 'remove', 'feature', 'unfeature', 'delete', 'note', 'note-delete', 'photo-remove', 'photo-first', 'photo-add', 'rate-link', 'page-link', 'more-use', 'more-drop'];
const visit = (method, path, login) =>
  fetch(site + path, { method: method === 'POST' ? 'GET' : method, redirect: 'manual', headers: { cookie: login, origin: site, 'sec-fetch-mode': 'navigate' } });
const ratingId = sql("SELECT id FROM ratings WHERE status = 'waiting' LIMIT 1")[0].id;
const tipId = sql('SELECT id FROM shop_tips LIMIT 1')[0].id;
const before = everything();
for (const [who, value] of Object.entries(falseLogins)) {
  const problems = [];
  const look = async (method, path, answer, hops = 0) => {
    const text = await answer.text();
    const type = answer.headers.get('content-type') ?? '';
    if (![301, 302, 303, 307, 308, 401, 403, 404, 405].includes(answer.status)) problems.push([method, path, answer.status]);
    // Sent to another address? Go there too, with the same false login, and look again.
    const next = answer.headers.get('location');
    if (next && hops > 4) problems.push([method, path, 'goes round and round']);
    else if (next) {
      const to = new URL(next, site);
      if (to.origin !== site) problems.push([method, path, 'leads to another website', next]);
      else await look(method, to.pathname + to.search, await visit(method, to.pathname + to.search, value), hops + 1);
    }
    if (secrets.some((s) => text.includes(s)) || /^image|csv/.test(type)) problems.push([method, path, 'shows something private']);
    if (answer.headers.get('set-cookie')?.match(/=\d{13}\./)) problems.push([method, path, 'gives a login']);
  };
  await Promise.all([
    ...addresses.flatMap((path) => ['GET', 'HEAD', 'PUT', 'DELETE'].map(async (method) =>
      look(method, path, await visit(method, path, value)))),
    ...actions.map(async (action) => look('POST', action, await send(site, '/admin/do', { ref: action === 'feature' || action.startsWith('more') ? liveOne : newOne, action, sure: 'yes', words: 'x', note: 'x', id: '1', photo: photo.slice(0, -4), 'fix-links': 'yes', ...allTicks }, value))),
    ...['send', 'open', 'open-send', 'go', 'try', 'stop'].map(async (action) => look('POST', `news ${action}`, await send(site, '/admin/news/do', { action, id: '1', sure: 'yes', title: 'x', words: 'x', opens: '/' }, value))),
    send(site, '/admin/data/do', { action: 'delete', number: '1' }, value).then((r) => look('POST', 'delete a contact', r)),
    send(site, '/admin/data/do', { action: 'connect', words: 'x', to: 'category:Travel' }, value).then((r) => look('POST', 'connect words', r)),
    send(site, `/admin/${newOne}/edit`, { name: 'Hacked' }, value).then((r) => look('POST', 'edit', r)),
    ...['show', 'stars', 'hide'].map(async (action) => look('POST', `rating ${action}`, await send(site, '/admin/ratings/do', { action, id: String(ratingId) }, value))),
    ...['invited', 'no', 'delete'].map(async (action) => look('POST', `shops ${action}`, await send(site, '/admin/shops/do', { action, id: String(tipId) }, value))),
    ...['report', 'intro'].flatMap((type) => ['done', 'delete'].map(async (action) => look('POST', `messages ${action}`, await send(site, '/admin/messages/do', { type, action, id: String(messageId(type)) }, value)))),
  ]);
  check(`${who}: sees nothing, changes nothing`, !problems.length && everything() === before, problems);
}
const box = await fetch(site + '/admin');
const boxText = await box.text();
check('a stranger gets only a login box', box.status === 401 && boxText.includes('Admin key') && !/\/admin\/(do|HP|photo|businesses)/.test(boxText));
check('admin is never saved by the browser, framed or listed in Google', box.headers.get('cache-control').includes('no-store') && box.headers.get('x-frame-options') === 'DENY' && box.headers.get('x-robots-tag').includes('noindex'));

title('With MAS logged in, but the order comes from another website');
for (const [name, origin] of [['bad website', 'https://bad.example'], ['no address', 'null']]) {
  const tries = await Promise.all([
    send(site, '/admin/do', { ref: newOne, action: 'reject' }, cookie, { origin }),
    send(site, `/admin/${newOne}/edit`, { name: 'Hacked' }, cookie, { origin }),
    send(site, '/admin/data/do', { action: 'delete', number: '1' }, cookie, { origin }),
    send(site, '/admin/login', { key }, '', { origin }),
    send(site, '/admin/messages/do', { type: 'report', action: 'delete', id: String(messageId('report')) }, cookie, { origin }),
    send(site, '/admin/ratings/do', { action: 'show', id: String(ratingId) }, cookie, { origin }),
    send(site, '/admin/shops/do', { action: 'delete', id: String(tipId) }, cookie, { origin }),
  ]);
  check(`${name}: stopped`, tries.every((r) => r.status === 403) && everything() === before, tries.map((r) => r.status));
}

title('The login');
const tryKey = (typed, from) => send(site, '/admin/login', { key: typed }, '', { 'cf-connecting-ip': from });
const place = (r) => r.headers.get('location');
for (const [name, typed] of [['empty', ''], ['wrong', 'x'.repeat(48)], ['almost right', key.slice(0, -1)], ['one letter more', key + 'a']])
  check(`${name} key: no`, await tryKey(typed, `test-${name}`).then((r) => place(r) === '/admin?no=wrong' && !r.headers.get('set-cookie')));
const right = await tryKey(` ${key} `, 'test-right');
const flags = right.headers.get('set-cookie') ?? '';
check('right key: yes, for 7 days', place(right) === '/admin' && flags.includes('Max-Age=604800'));
check('the cookie is safe', ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/'].every((f) => flags.includes(f)) && !flags.includes(key), flags);
const from = `test-${Math.random()}`;
const many = [];
for (let i = 0; i < 6; i++) many.push(place(await tryKey('x'.repeat(48), from)));
check('after 5 tries in a minute: stopped', many[4] === '/admin?no=wrong' && many[5] === '/admin?no=wait', many);
check('stopped means stopped, also with the right key', place(await tryKey(key, from)) === '/admin?no=wait');
check('the login leads only to our own admin', place(await send(site, '/admin/login', { key, open: '//bad.example' }, '', { 'cf-connecting-ip': 'test-open' })) === '/admin');
const files = readdirSync('.cloudflare/output', { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
check('the key is in no public file', files.filter((f) => f.parentPath.includes('/assets')).every((f) => !readFileSync(`${f.parentPath}/${f.name}`).includes(key)));

// ---------- 2. MAS on his phone ----------
title('MAS on his phone');
const browser = await browserTool().launch();
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
phone.setDefaultTimeout(8000);
const page = await phone.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/status of 40[01]/.test(m.text()) && errors.push(m.text()));
const says = (text) => page.locator('.done', { hasText: text }).first().waitFor().then(() => true, () => false);
const openPart = (name) => page.locator('summary', { hasText: name }).tap();
const messageText = async () => decodeURIComponent((await page.locator('[data-message] a').getAttribute('href')).split('text=')[1]);
try {
  await page.goto(`${site}/admin?open=${newOne}`); // the button in the email
  await page.fill('#key', key);
  await page.tap('text=Log in >> nth=-1');
  await page.waitForURL(`**/admin/${newOne}`);
  check('the email button leads through the login to the business', true);
  check('nothing is wider than the phone', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  check('photos show', await page.locator('.shots img').first().evaluate((i) => i.decode().then(() => i.naturalWidth > 100)));
  const small = await page.evaluate(() => [...document.querySelectorAll('button, .btn, summary, .tick, .all a, .go-back')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 43.5).map((e) => e.textContent.trim()));
  check('everything to tap is big enough', !small.length, small);

  await page.tap('text=Approve');
  check('approve without the ticks: not possible', row(newOne).status === 'new');
  check('also not when the phone is skipped', place(await send(site, '/admin/do', { ref: newOne, action: 'approve', 'ok-photos': 'yes' }, cookie)).includes('done=ticks') && row(newOne).status === 'new');
  for (const tick of (await page.locator('.ticks input').all()).slice(0, 3)) await tick.check();
  await page.reload();
  check('the ticks stay after a reload', (await page.locator('.ticks input:checked').count()) === 3);
  for (const tick of await page.locator('.ticks input').all()) await tick.check();
  await page.tap('text=Approve');
  check('approve', (await says('Approved. Now tell Rukhsar.')) && row(newOne).status === 'approved');
  check('the public copy has the right answers', liveRow(newOne)?.slug === 'rukhsars-tiffin', liveRow(newOne)?.slug);
  check('the public copy: lowest price', liveRow(newOne).price_from === 120, liveRow(newOne).price_from);
  const text = JSON.stringify(sql('SELECT * FROM live_businesses'));
  check('nothing private is in the public table', !['rukhsar@example.com', '₹10,000 to', 'one box to test', 'private'].some((s) => text.includes(s)));
  check('message: your page is live', (await messageText()).includes('/b/rukhsars-tiffin') && (await page.locator('[data-message] a').getAttribute('href')).startsWith('https://wa.me/447700900101?'));
  await page.fill('#message', 'My own words & more');
  check('changed words go into WhatsApp', (await messageText()) === 'My own words & more');

  await page.tap('text=Feature it');
  check('feature', (await says('Featured.')) && liveRow(newOne).featured === 1);

  await page.tap('.thumb >> text=Edit');
  await page.fill('#name', 'Tiffin & <b>Co</b>');
  await page.fill('#whatsapp', '12');
  await page.fill('#about', 'Call me on 98765 43210');
  await page.tap('#save');
  check('edit with mistakes: not saved, and the words stay', (await says('Not saved yet. 2 answers')) && (await page.inputValue('#name')) === 'Tiffin & <b>Co</b>' && row(newOne).name !== 'Tiffin & <b>Co</b>');
  await page.fill('#whatsapp', '+44 7700 900109');
  await page.fill('#about', 'New words');
  await page.fill('[name=price1]', '99');
  await page.tap('#save');
  check('edit', (await says('public page has the new answers')) && row(newOne).private_whatsapp === '+447700900109');
  check('the live copy changed too, the address stayed', liveRow(newOne).about === 'New words' && liveRow(newOne).price_from === 99 && liveRow(newOne).slug === 'rukhsars-tiffin');
  check('typed code stays text', (await page.locator('h1').textContent()) === 'Tiffin & <b>Co</b>');

  await openPart('Change photos');
  await page.selectOption('#place', 'logo');
  await page.setInputFiles('#new-photo', 'PROGRESS.md');
  check('a file that is no photo: refused', await page.locator('#photo-error', { hasText: 'not a photo' }).waitFor().then(() => true, () => false));
  await page.setInputFiles('#new-photo', 'test-data/photos/sample-gift.jpg');
  check('add a logo', (await says('Photos updated')) && !!liveRow(newOne).logo);
  await openPart('Change photos');
  const second = JSON.parse(row(newOne).photos)[1];
  await page.tap('text=Make it the main photo');
  await page.waitForFunction((name) => document.querySelector('.shots img')?.src.includes(name), second);
  check('choose the main photo', JSON.parse(liveRow(newOne).photos)[0] === second);
  await openPart('Change photos');
  await page.locator('.photo-list button', { hasText: 'Delete' }).first().tap();
  await page.waitForFunction(() => document.querySelectorAll('.shots li').length === 3); // the main photo, the logo and one product
  const gone = await fetch(`${site}/admin/photo/${second}-big`, { headers: { cookie } });
  check('delete a photo, also from the storage', JSON.parse(row(newOne).photos).length === 1 && gone.status === 404);

  // MAS changed photos and answers, so the public box says less until he looks again
  const boxOf = async () => (await (await fetch(`${site}/b/${liveRow(newOne).slug}`)).text()).split('id="checked"')[1].split('</section>')[0];
  check('after a change the page says less in “Checked by Halalpreneur”', !JSON.parse(liveRow(newOne).ticked).includes('photos') && !(await boxOf()).includes('hotos'), liveRow(newOne).ticked);
  check('and admin asks to check again', (await page.locator('.check-again .careful').textContent()).includes('You changed something'));
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/again.png`, fullPage: true });
  sql("UPDATE live_businesses SET live_since = '2026-01-02', checked_on = '2026-01-02' WHERE slug = ?", liveRow(newOne).slug);
  sql("UPDATE businesses SET live_since = '2026-01-02', checked_on = '2026-01-02' WHERE ref = ?", newOne);
  for (const tick of await page.locator('.check-again [type=checkbox]').all()) await tick.check();
  await page.tap('text=I checked it today');
  check('check again: all points and today’s date, but not “new” again', (await says('Checked again')) && JSON.parse(liveRow(newOne).ticked).length === 6 && liveRow(newOne).checked_on > '2026-06' && liveRow(newOne).live_since === '2026-01-02' && (await boxOf()).includes('hotos'), liveRow(newOne));
  const productPhoto = () => JSON.parse(liveRow(newOne).products)[0].photo;
  check('the product has its photo', !!productPhoto());
  await openPart('Change photos');
  await page.locator('.photo-list button', { hasText: 'Delete' }).last().tap();
  await page.waitForFunction(() => document.querySelectorAll('.shots li').length === 2);
  check('delete the photo of a product', !productPhoto() && JSON.parse(liveRow(newOne).products).length === 2);

  await page.fill('#note', 'Call after Asr');
  await page.tap('text=Save note');
  check('write a note', await page.locator('.notes', { hasText: 'Call after Asr' }).waitFor().then(() => true, () => false));

  await openPart('Needs a fix');
  await page.locator('[name=fix-links]').check();
  await page.fill('#fix-words', 'Please add your logo');
  await page.tap('text=Save as “Needs a fix”');
  check('needs a fix: off the website', (await says('Saved as')) && row(newOne).status === 'needs a fix' && !liveRow(newOne));
  check('message: something needs a fix', /one of your links[\s\S]*- Please add your logo/.test(await messageText()), await messageText());

  await page.goto(`${site}/admin/${scam}`);
  await openPart('Reject');
  await page.fill('#no-words', 'We do not list fixed returns.');
  await page.locator('details button', { hasText: 'Reject' }).tap();
  check('reject', (await says('Rejected.')) && row(scam).status === 'rejected');
  check('message: sorry', /can’t list it this time[\s\S]*fixed returns/.test(await messageText()));
  await openPart('Delete for ever');
  await page.tap('.btn.danger');
  check('delete for ever needs the tick', !!row(scam));
  await page.locator('[name=sure]').check();
  await page.tap('.btn.danger');
  check('delete for ever', (await says('Deleted for ever')) && !row(scam));

  await page.goto(`${site}/admin/${liveOne}`);
  await openPart('Remove');
  await page.locator('details button', { hasText: 'Remove' }).tap();
  check('remove: off the website, answers stay', (await says('Taken off the website')) && !liveRow(liveOne) && row(liveOne).status === 'removed');
  check('a live business can’t be deleted for ever by mistake', place(await send(site, '/admin/do', { ref: newOne, action: 'delete', sure: 'yes' }, cookie)).includes('not-deleted'));

  await page.goto(`${site}/admin?q=900109`);
  check('find a business by its phone number', (await page.locator('.inbox li').count()) === 1);
  await page.goto(`${site}/admin`);
  const [download] = await Promise.all([page.waitForEvent('download'), page.tap('text=Download the CSV file')]);
  const csv = readFileSync(await download.path(), 'utf8');
  check('download', download.suggestedFilename().endsWith('.csv') && csv.startsWith('\uFEFF"Number"') && csv.includes('نور Skin') && csv.includes('Call after Asr'));
  check('download: no cell can run as a formula', !/(^|,|\n)"?[=+@-]/m.test(csv.replace(/"(?:[^"]|"")*"/g, (c) => (/^"[\s]*[=+@-]/.test(c) ? c : '""'))));

  await page.tap('text=new messages from visitors');
  await page.waitForURL('**/admin/messages');
  const cards = page.locator('.messages article');
  check('messages: the investor request and the report', (await cards.count()) === 2 && (await cards.first().textContent()).includes('haroon@example.com') && (await cards.last().textContent()).includes('did not answer for one week'));
  check('messages: nothing is wider than the phone', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/messages.png`, fullPage: true });
  await cards.first().locator('text=Done').tap();
  await page.locator('.is-done').waitFor();
  check('messages: done', sql('SELECT status FROM intro_requests WHERE id = ?', messageId('intro'))[0].status === 'done');
  const old = messageId('intro');
  await page.locator('.is-done >> text=Delete for ever').tap();
  await page.waitForFunction(() => document.querySelectorAll('.messages article').length === 1);
  check('messages: delete', !sql('SELECT 1 FROM intro_requests WHERE id = ?', old).length);

  await page.tap('.admin-top >> text=Data');
  await page.waitForURL('**/admin/data');
  await page.tap('text=Since the start');
  await page.waitForURL('**/admin/data?days=0');
  const data = await page.locator('main').innerText();
  const line = (name) => data.match(new RegExp(`${name}\\n+([\\d,]+)\\n`))?.[1];
  check('data: the steps', [line('Visitors'), line('Saw the invite'), line('Opened it'), line('Gave a contact'), line('WhatsApp'), line('Email')].join(' ') === '1,480 412 96 18 13 5', data.slice(0, 600));
  check('data: percentages', ['28% of all visitors', '23% of those who saw it', '1.2% of all visitors, 19% of those who opened it', '72% of all contacts'].every((text) => data.includes(text)));
  check('data: what they look for, and where', line('Food and drinks') === '118' && line('Hyderabad') === '102');
  check('data: searches that found nothing', /“abaya”\n+Delhi · 6 asked us to find it · last today\n+29/.test(data) && data.indexOf('“cake”') > data.indexOf('Searches that worked'), data.slice(1500, 2600));
  check('data: nothing is wider than the phone', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.check('#missing [value=attar]');
  await page.tap('#missing [value=connect]');
  await page.waitForURL('**done=choose**');
  check('connect: without a choice nothing happens', !sql('SELECT 1 FROM word_links').length);
  await page.goto(`${site}/admin/data?days=0`);
  await page.check('#missing [value=attar]');
  await page.selectOption('#to', 'category:Beauty and personal care');
  await page.tap('#missing [value=connect]');
  await page.waitForURL('**done=connected**');
  check('connect: the words lead to the category, and leave the list', JSON.stringify(sql('SELECT words, category, business_id FROM word_links')) === '[{"words":"attar","category":"Beauty and personal care","business_id":null}]' && !(await page.locator('#missing [type=checkbox][value=attar]').count()));
  check('connect: Explore knows it at once', (await (await fetch(`${site}/explore`)).text()).includes('attar'));
  await page.tap('#missing summary');
  await page.tap('#missing [value=disconnect]');
  await page.waitForURL('**done=disconnected**');
  check('connect: undo', !sql('SELECT 1 FROM word_links').length);
  await page.goto(`${site}/admin/data?days=0`);
  const [file] = await Promise.all([page.waitForEvent('download'), page.tap('text=Download all as CSV')]);
  const contacts = readFileSync(await file.path(), 'utf8').trim().split('\r\n');
  check('contacts: the CSV has all, and no number runs as a formula', contacts.length === 19 && contacts[1] === `"18","Ayesha Khan","Hyderabad","'+447700900501","","yes","${sql("SELECT date('now', '+330 minutes') AS d")[0].d}","10"`, contacts.slice(0, 2));
  await page.locator('.people li', { hasText: 'Tariq Naseem' }).locator('summary').tap();
  await page.tap('text=Delete no. 16 for ever');
  await page.waitForURL('**/admin/data?done=deleted');
  check('contacts: delete', !sql('SELECT 1 FROM contacts WHERE member_no = 16').length && sql('SELECT COUNT(*) AS n FROM contacts')[0].n === 17);
  await page.goto(`${site}/admin/data?days=0`);
  check('data: the steps stay right after a delete', (await page.locator('main').innerText()).includes('1.2% of all visitors'));
  await page.goto(`${site}/admin/data?days=7`);
  check('data: 7 days show less', !(await page.locator('main').innerText()).includes('1,480'));

  await page.goto(`${site}/admin`);
  await page.tap('text=Log out');
  await page.waitForSelector('#key');
  await page.goto(`${site}/admin/${newOne}`);
  check('after log out: only the login box', (await page.locator('#key').count()) === 1 && !(await page.content()).includes('Tiffin'));
} catch (error) {
  check('the test stopped here', false, error.message);
}
check('no errors in the browser', !errors.length, errors);

await browser.close();
removeMadeUp();
stop();
console.log(bad ? `\n${bad} problem(s)` : '\nAll good: admin is closed for strangers, and works for MAS.');
process.exit(bad ? 1 : 0);
