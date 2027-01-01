// Tests the founder's private page ( /my/<code> ), and attacks it like somebody who has ANOTHER founder's link.
// Run it with: npm run test:founder   (after npm run setup). It uses only made-up businesses.
import { mkdirSync, readFileSync } from 'node:fs';
import { allTicks, approve, browserTool, loadLiveOnes, logIn, photoFile, removeMadeUp, send, sendJson, sql, startSite } from './local-site.mjs';

let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)?.slice(0, 300)}`);
};
const title = (text) => console.log('\n' + text);

removeMadeUp();
const { site, stop } = await startSite(4361);
const cookie = await logIn(site);
const browser = await browserTool().launch();

try {
  const refs = await loadLiveOnes(site, cookie);
  const row = (ref) => sql('SELECT * FROM businesses WHERE ref = ?', ref)[0];
  const live = (ref) => sql('SELECT l.* FROM live_businesses l JOIN businesses b ON b.id = l.business_id WHERE b.ref = ?', ref)[0];
  const act = (ref, action, more = {}) => send(site, '/admin/do', { ref, action, ...more }, cookie);
  // A = the founder we attack. B = the attacker, who has only their own link
  const [a, b] = [refs[0], refs[1]];
  // Private things of A that must never show on A's own page either
  sql("UPDATE businesses SET private_whatsapp = '+447700900123', private_email = 'secret.a@example.com', private_revenue = '₹5 lakh to ₹25 lakh' WHERE ref = ?", a);
  await act(a, 'note', { note: 'SECRET-NOTE-ABOUT-A' });
  const A = row(a), B = row(b);
  const slugA = A.slug, slugB = B.slug;
  const get = (path, more = {}) => fetch(site + path, { redirect: 'manual', ...more });
  const text = (path) => get(path).then((r) => r.text());

  title('The link');
  check('every founder has a link of 24 signs, all different', sql('SELECT more_code FROM businesses').every((r) => /^[\da-f]{24}$/.test(r.more_code)) && sql('SELECT COUNT(DISTINCT more_code) AS n, COUNT(*) AS m FROM businesses').every((r) => r.n === r.m));
  const own = await get(`/my/${A.more_code}`);
  const page = await own.text();
  check('it opens without a password', own.status === 200 && page.includes(A.name));
  check('Google is told to stay away', own.headers.get('x-robots-tag')?.includes('noindex') && page.includes('name="robots" content="noindex"'));
  check('never kept, and the link goes to no other website', own.headers.get('cache-control') === 'no-store' && own.headers.get('referrer-policy') === 'no-referrer');
  check('no link preview that would carry the address', !page.includes('og:url') && !page.includes('rel="canonical"'));
  const hidden = ['447700900123', '7700 900123', 'secret.a@example.com', '5 lakh', 'SECRET-NOTE'];
  const change = await text(`/my/${A.more_code}/change`);
  check('no income, private number, email or notes on the page', hidden.every((h) => !page.includes(h) && !change.includes(h)), hidden.filter((h) => page.includes(h) || change.includes(h)));

  title('Guessing');
  const tries = ['a'.repeat(24), '0'.repeat(24), A.more_code.slice(0, 23), A.more_code + '0', A.more_code.toUpperCase(), A.ref, String(A.id), slugA, "' OR 1=1 --", '%27%20OR%201=1', '..%2F..%2Fadmin', '%00', A.more_code.slice(0, 23) + (A.more_code.endsWith('0') ? '1' : '0')];
  for (const path of ['', '/change']) {
    const got = await Promise.all(tries.map(async (t) => { const r = await get(`/my/${t}${path}`); return [t, r.status, (await r.text()).includes(A.name) && t !== slugA]; }));
    check(`wrong codes find nothing${path}`, got.every(([, status, shows]) => status === 404 && !shows), got.filter(([, s, n]) => s !== 404 || n));
  }

  title('Never on a public page, in Google or in the counts');
  const codes = sql('SELECT more_code FROM businesses').map((r) => r.more_code);
  const public_ = ['/', '/explore', '/investors', '/list', '/saved', `/saved/labels?shops=${slugA},${slugB}`, '/me', '/friday', '/about', '/privacy', '/sitemap.xml', '/robots.txt', `/b/${slugA}`, `/b/${slugA}/kit`, '/sw.js'];
  const leaks = [];
  for (const path of public_) { const body = await text(path); if (codes.some((c) => body.includes(c))) leaks.push(path); }
  check('no public page holds any link', !leaks.length, leaks);
  await sendJson(site, '/api/count', { kind: 'page', page: `/my/${A.more_code}`, visit: crypto.randomUUID() });
  await sendJson(site, '/api/count', { kind: 'page', slug: A.more_code, visit: crypto.randomUUID() });
  check('the counts take no private address', !JSON.stringify(sql('SELECT * FROM events')).includes(A.more_code));

  title('Somebody with another founder’s link');
  const snapshot = () => JSON.stringify([row(a), live(a), sql('SELECT * FROM additions WHERE business_id = ?', A.id)]);
  const before = snapshot();
  const photoA = JSON.parse(A.photos)[0].split('/')[1];
  const photoB = JSON.parse(B.photos)[0].split('/')[1];
  check('B sees their own photo', (await get(`/my/${B.more_code}/photo/${photoB}`)).status === 200);
  check('B can’t open a photo of A through their own link', (await get(`/my/${B.more_code}/photo/${photoA}`)).status === 404);
  check('nor with the full name', (await get(`/my/${B.more_code}/photo/${encodeURIComponent(JSON.parse(A.photos)[0])}`)).status === 404);
  const moreAs = async (code, answers, files = {}) => {
    const body = new FormData();
    body.set('answers', JSON.stringify({ seconds: 60, code, ...answers }));
    for (const [field, file] of Object.entries(files)) for (const size of ['big', 'small']) body.set(`${field}-${size}`, new Blob([readFileSync(photoFile(file, size))]), 'p.jpg');
    return fetch(site + '/api/more', { method: 'POST', body, headers: { origin: site, 'cf-connecting-ip': `t-${Math.random()}` } });
  };
  await moreAs(B.more_code, { gone: photoA + '\n' + JSON.parse(A.photos)[0], first: photoA, id: A.id, ref: A.ref, business_id: A.id });
  check('B can’t take A’s photo away or move it', snapshot() === before && !sql('SELECT 1 FROM additions WHERE business_id = ?', B.id).length, sql('SELECT * FROM additions'));
  await moreAs(B.more_code, { about: 'Changed by B', ref: A.ref, business_id: A.id });
  check('what B sends goes only to B', snapshot() === before && sql('SELECT business_id FROM additions')[0]?.business_id === B.id);
  const my = (data, more) => sendJson(site, '/api/my', data, more);
  for (const doIt of ['pause', 'delete', 'open', 'undo']) await my({ code: B.more_code.slice(0, 23) + 'x', do: doIt, ref: A.ref, slug: slugA });
  check('a wrong code can’t pause, delete or undo', snapshot() === before);
  check('from another website: stopped', (await my({ code: A.more_code, do: 'delete' }, { origin: 'https://bad.example' })).status === 403 && snapshot() === before);
  check('only POST', (await get(`/api/my?code=${A.more_code}&do=delete`)).status >= 400 && snapshot() === before);
  for (const answers of [{ orderTo: '+447700900999', whatsapp: '+447700900999', name: 'Stolen', city: 'Pune', category: 'Travel' }, { revenue: 'Nothing yet', email: 'x@example.com', status: 'approved', paused_until: '' }])
    await moreAs(A.more_code, answers);
  check('even with the right link: order number, name and private answers stay', snapshot() === before);
  check('a phone number in the one line is refused', (await moreAs(A.more_code, { line: 'Call 98765 43210' })).status === 400);
  check('a page keeps at least one photo', (await moreAs(A.more_code, { gone: JSON.parse(A.photos).map((p) => p.split('/')[1]).join('\n') })).status === 400);
  await my({ code: B.more_code, do: 'undo' });

  title('A change: the old page stays until MAS approves');
  const beforePage = await text(`/b/${slugA}`);
  const changed = await moreAs(A.more_code, { line: 'New line about our cakes', price1: '999', product1: 'New cake' }, { photo1: 'sample-soap.jpg' });
  check('it is taken', changed.ok, await changed.clone().text());
  check('the public page is the old one', (await text(`/b/${slugA}`)).includes(A.line) && !(await text(`/b/${slugA}`)).includes('New line about our cakes') && beforePage.includes(A.line));
  check('the founder reads that it waits', (await text(`/my/${A.more_code}`)).includes('We have your change'));
  const admin = await get(`/admin/${a}`, { headers: { cookie } }).then((r) => r.text());
  const box = admin.slice(admin.indexOf('id="more"'), admin.indexOf('Approve the change'));
  check('admin shows old and new, and only what changed', box.includes('<del') && box.includes(A.line) && box.includes('New line about our cakes') && !box.includes('Why they started') && !box.includes('Offer'), box);
  await act(a, 'more-use');
  check('one tap: the change is live', (await text(`/b/${slugA}`)).includes('New line about our cakes') && JSON.parse(live(a).photos).length === JSON.parse(A.photos).length + 1);
  const ids = () => JSON.parse(row(a).photos).map((p) => p.split('/')[1]);
  const [one, two] = ids();
  await moreAs(A.more_code, { gone: one, first: ids().at(-1) });
  check('a photo to take away waits too', ids().includes(one));
  const second = ids().at(-1);
  await act(a, 'more-use');
  check('approved: the photo is gone, the chosen one is first', !ids().includes(one) && ids()[0] === second && ids().includes(two), ids());
  check('and it is gone from the storage', (await get(`/admin/photo/${JSON.parse(A.photos)[0]}-small`, { headers: { cookie } })).status === 404);

  title('Where the listing is');
  const waiting = await (async () => {
    const body = new FormData();
    body.set('answers', JSON.stringify({ sendId: '00000000-0000-4000-8000-000000000900', founder: 'Test Founder', name: 'Waiting Shop', line: 'Dates in gift boxes', category: 'Food and drinks', city: 'Pune', sellsIn: 'my city', stage: 'Launched', orderBy: 'whatsapp', orderTo: '+447700900555', promise1: 'yes', promise2: 'yes', promise3: 'yes', promise4: 'yes', seconds: 60 }));
    for (const size of ['big', 'small']) body.set(`photo1-${size}`, new Blob([readFileSync(photoFile('sample-soap.jpg', size))]), 'p.jpg');
    return fetch(site + '/api/list', { method: 'POST', body, headers: { origin: site, 'cf-connecting-ip': 'w' } }).then((r) => r.json());
  })();
  const W = () => row(waiting.ref);
  const mine = () => text(`/my/${W().more_code}`);
  check('the thank-you link is this page', waiting.more === W().more_code);
  check('new: “We got it”', (await mine()).includes('Your listing is with us'));
  await get(`/admin/${waiting.ref}`);
  check('a stranger opening admin changes nothing', !W().seen_on);
  await get(`/admin/${waiting.ref}`, { headers: { cookie } });
  check('MAS opened it: “We are checking it”', (await mine()).includes('We look at every listing by hand'));
  await act(waiting.ref, 'fix', { words: 'Please send a clearer photo' });
  check('needs a fix: the founder reads what', (await mine()).includes('It needs a fix') && (await mine()).includes('Please send a clearer photo'));
  check('no numbers and no kit before it was live', !(await mine()).includes('Your numbers') && !(await mine()).includes('founder kit'));
  await act(waiting.ref, 'reject', { words: 'Not this time' });
  check('rejected: no changes any more', (await mine()).includes('can’t list it') && (await get(`/my/${W().more_code}/change`)).status === 404 && (await moreAs(W().more_code, { about: 'x' })).status === 404);

  title('Honest numbers');
  sql('DELETE FROM events');
  sql('DELETE FROM supports WHERE business_id = ?', A.id);
  const visit = () => crypto.randomUUID();
  const twice = visit();
  for (const v of [twice, twice, visit(), visit()]) await sendJson(site, '/api/count', { kind: 'page', slug: slugA, visit: v });
  await sendJson(site, '/api/count', { kind: 'order', slug: slugA, visit: twice });
  await sendJson(site, '/api/count', { kind: 'share', slug: slugA, visit: twice });
  await sendJson(site, '/api/count', { kind: 'share', slug: slugA, kit: true, visit: visit() });
  await sendJson(site, '/api/support', { slug: slugA, browser: crypto.randomUUID(), on: true });
  sql("INSERT INTO events (kind, visit, business_id, created_at) VALUES ('page', 'old', ?, datetime('now', '-20 days'))", A.id);
  const numbers = (await text(`/my/${A.more_code}`)).replace(/<small[^>]*>[\s\S]*?<\/small>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const line = (name) => numbers.match(new RegExp(`${name} (\\d+) (\\d+)`))?.slice(1).join(' / ');
  check('views: this week and in total, one visit once', line('People saw your page') === '3 / 4', line('People saw your page'));
  check('orders, and shares without the kit', line('Tapped order') === '1 / 1' && line('Shared your page') === '1 / 1', [line('Tapped order'), line('Shared your page')]);
  check('saves', line('Saved your shop') === '1 / 1', line('Saved your shop'));

  title('Pause, and delete');
  const shop = async () => (await text('/explore')).includes(`/b/${slugA}"`);
  check('no day in the past', (await my({ code: A.more_code, do: 'pause', until: '2020-01-01' })).status === 400 && !row(a).paused_until);
  await my({ code: A.more_code, do: 'pause' });
  const closed = await text(`/b/${slugA}`);
  check('paused at once: no order button, and it says so', closed.includes('Taking a break') && !closed.includes('data-order') && !closed.includes('wa.me/'), closed.match(/wa\.me\/\d*/)?.[0]);
  check('and it is out of the search and Home', !(await shop()) && !(await text('/')).includes(`/b/${slugA}"`));
  check('a saved shop still shows, with the words', (await text(`/saved/labels?shops=${slugA}`)).includes('Taking a break'));
  await my({ code: A.more_code, do: 'open' });
  check('open again', (await shop()) && (await text(`/b/${slugA}`)).includes('data-order'));
  await my({ code: A.more_code, do: 'pause', until: new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10) });
  check('with a day: closed until then', !(await shop()));
  sql("UPDATE live_businesses SET paused_until = '2020-01-01' WHERE slug = ?", slugA);
  check('that day has come: open by itself', await shop());
  await my({ code: A.more_code, do: 'open' });
  await my({ code: A.more_code, do: 'delete' });
  check('delete asked: takes no orders, nothing deleted yet', !(await shop()) && !!row(a)?.delete_asked && (await text(`/b/${slugA}`)).includes('Taking a break'));
  check('admin tells MAS', (await get('/admin', { headers: { cookie } }).then((r) => r.text())).includes('asks to delete'));
  await my({ code: A.more_code, do: 'open' });
  check('the founder can take it back', (await shop()) && !row(a).delete_asked);

  title('A new link');
  const old = row(a).more_code;
  await send(site, '/admin/do', { ref: a, action: 'page-link' });
  check('a stranger can’t make one', row(a).more_code === old);
  await act(a, 'page-link');
  const fresh = row(a).more_code;
  const stopped = await Promise.all([get(`/my/${old}`), get(`/my/${old}/change`), get(`/my/${old}/photo/${second}`), moreAs(old, { about: 'thief' }), my({ code: old, do: 'delete' })]);
  check('the old one stops at once, everywhere', fresh !== old && stopped.every((r) => r.status === 404) && !row(a).delete_asked, stopped.map((r) => r.status));
  check('the new one works', (await get(`/my/${fresh}`)).status === 200);
  check('the old “Add more” address leads to the new page', (await get(`/list/more/${fresh}`)).headers.get('location') === `/my/${fresh}/change`);
  sql("UPDATE businesses SET created_at = datetime('now', '-2 days') WHERE ref = ?", a);
  const again = new FormData();
  again.set('answers', JSON.stringify({ sendId: row(a).send_id }));
  const repeat = await fetch(site + '/api/list', { method: 'POST', body: again, headers: { origin: site, 'cf-connecting-ip': 'r' } }).then((r) => r.json());
  check('sending the old form again does not give the new link', repeat.more !== fresh, repeat);
  const csv = await get('/admin/businesses.csv', { headers: { cookie } }).then((r) => r.text());
  check('not in the download', !csv.includes(fresh));
  const adminPage = await get(`/admin/${a}`, { headers: { cookie } }).then((r) => r.text());
  check('admin can send it again on WhatsApp', adminPage.includes('Send the link again') && adminPage.includes(encodeURIComponent(`/my/${fresh}`)));

  title('On a small phone');
  const phone = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  phone.setDefaultTimeout(15_000);
  const tab = await phone.newPage();
  const errors = [];
  const asked = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  tab.on('request', (r) => asked.push(`${r.url()} ${r.headers().referer ?? ''} ${r.postData() ?? ''}`));
  const folder = process.env.SHOTS;
  if (folder) mkdirSync(folder, { recursive: true });
  const shot = async (name) => {
    if (!folder) return;
    await tab.screenshot({ path: `${folder}/${name}-phone.png`, fullPage: true });
    await tab.setViewportSize({ width: 1280, height: 800 });
    await tab.screenshot({ path: `${folder}/${name}-laptop.png`, fullPage: true });
    await tab.setViewportSize({ width: 360, height: 640 });
  };
  const narrow = () => tab.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const small = () => tab.evaluate(() => [...document.querySelectorAll('main .btn, main summary, main .jump a, main .now-shots label')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.textContent.trim()));
  await tab.goto(`${site}/my/${fresh}`);
  await shot('my-page');
  check('not wider than the phone, buttons big enough', (await narrow()) && !(await small()).length, await small());
  const views = () => sql("SELECT COUNT(*) AS n FROM events WHERE kind = 'page' AND business_id = ?", A.id)[0].n;
  const count = views();
  await tab.goto(`${site}/b/${slugA}`);
  await tab.waitForTimeout(800);
  check('the founder’s own visit is not counted', views() === count);
  await tab.goto(`${site}/my/${fresh}/change`);
  await shot('change');
  check('“Change my page” is not wider than the phone', (await narrow()) && !(await small()).length, await small());
  await tab.click('#send-more');
  check('nothing changed: it says so', (await tab.locator('#more [role=alert]').textContent()).includes('Nothing is different'));
  await tab.fill('[name=price1]', '₹1,234');
  await tab.locator('[name=gone]').first().check();
  await tab.click('#send-more');
  check('the only photo can’t just go', (await tab.locator('[data-q=photos] .error').textContent()).includes('keep or add'));
  await tab.setInputFiles('[data-picker=photos] input', photoFile('sample-soap.jpg', 'big'));
  await tab.waitForSelector('[data-picker=photos] .shots li');
  await tab.waitForTimeout(3200); // faster than 3 seconds looks like a robot
  await tab.click('#send-more');
  await tab.waitForSelector('#more-thanks:not([hidden])');
  const packet = () => sql('SELECT * FROM additions WHERE business_id = ?', A.id)[0];
  check('sent from the phone', packet()?.answers.includes('1,234') && JSON.parse(packet().gone).length === 1, packet());
  await tab.goto(`${site}/my/${fresh}`);
  await tab.click('[data-do=undo]');
  await tab.waitForSelector('[data-do=undo]', { state: 'detached' });
  check('taken back with one tap', !packet());
  await tab.click('[data-do=pause]');
  await tab.waitForSelector('[data-do=open]');
  await shot('paused');
  await tab.click('[data-do=open]');
  await tab.waitForSelector('[data-do=pause]');
  check('pause and open from the phone', !row(a).paused_until);
  await tab.click('details.delete summary');
  await tab.click('[data-do=delete]');
  await tab.waitForSelector('[data-do=open]');
  check('delete asked from the phone', !!row(a).delete_asked);
  await tab.click('[data-do=open]');
  await tab.waitForSelector('[data-do=pause]');
  await tab.click('a[href="/about"] >> nth=0').catch(() => {});
  await tab.waitForTimeout(500);
  const told = asked.filter((r) => r.includes(fresh) && !r.startsWith(`${site}/my/`) && !r.startsWith(`${site}/api/my `) && !r.startsWith(`${site}/api/more `));
  check('the link is sent only to its own page and its own buttons', !told.length, told);
  const kept = await tab.evaluate(() => JSON.stringify(localStorage));
  check('and the phone does not save it', !kept.includes(fresh), kept);
  check('no errors in the browser', !errors.length, errors);
} catch (error) {
  bad++;
  console.error(error);
} finally {
  await browser.close();
  removeMadeUp();
  stop();
}
console.log(bad ? `\n${bad} problem(s).` : '\nAll good.');
process.exit(bad ? 1 : 0);
