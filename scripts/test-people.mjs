// Tests "Learning about people without login": the taps, the invite, the member card and the counts.
// Run it with: npm run test:people   (after npm run setup). It uses only made-up businesses and people.
import { liveBusinesses } from '../test-data/made-up.mjs';
import { adminKey, browserTool, loadLiveOnes, logIn, removeMadeUp, sendJson, sql, startSite } from './local-site.mjs';

let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
const title = (text) => console.log('\n' + text);

removeMadeUp();
const { site, stop } = await startSite(4339);
await loadLiveOnes(site, await logIn(site));
const wait = (time) => new Promise((done) => setTimeout(done, time));
/** Waits until the database has what we want. Counts arrive a moment after the tap. */
async function until(name, right, look) {
  let now;
  for (let i = 0; i < 40; i++) {
    now = look();
    if (right(now)) return check(name, true);
    await wait(100);
  }
  check(name, false, now);
}
const events = (kind) => sql('SELECT e.*, l.slug FROM events e LEFT JOIN live_businesses l USING (business_id) WHERE kind = ? ORDER BY id', kind);
const one = (list) => list.length === 1;

const browser = await browserTool().launch();
const errors = [];
async function newPhone(motion = 'reduce') {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: motion });
  context.setDefaultTimeout(8000);
  await context.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = async (what) => void (window.shared = what);
  });
  const tab = await context.newPage();
  tab.on('pageerror', (e) => errors.push(e.message));
  return tab;
}
const visitOf = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('visit')).id);

try {
  title('What are you looking for?');
  const tab = await newPhone('no-preference');
  await tab.goto(`${site}/explore`);
  await until('the open page is counted', (e) => one(e) && e[0].detail === '/explore', () => events('page'));
  check('the invite is not there before a tap', !(await tab.locator('#invite').isVisible()));
  await tab.tap('[data-wish="Food and drinks"]');
  const wishes = () => sql('SELECT category, city FROM interests ORDER BY id').map((w) => `${w.category}/${w.city}`).join();
  await until('one tap is enough', (w) => w === 'Food and drinks/', wishes);
  await tab.tap('[data-wish="Travel"]');
  await tab.tap('[data-wish="Education"]');
  await tab.tap('[data-wish="Education"]');
  await tab.tap('[data-wish-city="Hyderabad"]');
  await until('the city goes to all taps, and a second tap takes one back', (w) => w === 'Food and drinks/Hyderabad,Travel/Hyderabad', wishes);
  check('the invite asks about exactly this', (await tab.locator('[data-question]').textContent()) === 'Want to know when we add a travel business in Hyderabad?', await tab.locator('[data-question]').textContent());

  title('The invite');
  await tab.locator('[data-part=ask]').scrollIntoViewIfNeeded();
  await until('seen is counted when it is on the screen', one, () => events('invite-seen'));
  check('it never covers the page', await tab.evaluate(() => getComputedStyle(document.getElementById('invite')).position === 'static' && !document.querySelector('dialog[open]')));
  await tab.tap('[data-yes]');
  await until('opened is counted', one, () => events('invite-opened'));
  check('the city is filled in already', (await tab.inputValue('.invite [name=city]')) === 'Hyderabad');
  check('nothing is ticked before', !(await tab.isChecked('[name=updates]')) && !(await tab.isChecked('[name=agree]')) && !(await tab.locator('[name=by]:checked').count()));
  const says = async (text, name) => check(name, (await tab.locator('.invite [role=alert]').textContent()).includes(text), await tab.locator('.invite [role=alert]').textContent());
  await tab.tap('[data-submit]');
  await says('write your name', 'empty name: a clear message');
  await tab.fill('.invite [name=name]', 'Zara <b>Test</b>');
  await tab.tap('[data-submit]');
  await says('WhatsApp or email', 'no choice: a clear message');
  await tab.locator('[name=by][value=whatsapp]').tap();
  check('WhatsApp opens the number keyboard', (await tab.getAttribute('.invite [name=contact]', 'type')) === 'tel');
  await tab.fill('.invite [name=contact]', '12345');
  await tab.tap('[data-submit]');
  await says('check this number', 'wrong number: a clear message');
  await tab.fill('.invite [name=contact]', '+44 7700 900 599');
  await tab.tap('[data-submit]');
  await says('tick this box', 'no tick: a clear message');
  check('until now nothing is saved', !sql('SELECT 1 FROM contacts').length);
  await tab.locator('[name=agree]').check();
  await wait(3000); // faster than 3 seconds looks like a robot
  await tab.tap('[data-submit]');

  title('The member card');
  await tab.locator('.member-card img').waitFor().catch(async () => check('the card comes', false, await tab.locator('.invite').innerText()));
  const saved = sql('SELECT * FROM contacts')[0];
  check('the contact is saved, without updates because that tick was empty', saved.name === 'Zara <b>Test</b>' && saved.whatsapp === '+447700900599' && saved.email === '' && saved.wants_updates === 0, saved);
  check('only the day is saved, not the hour', saved.created_at.endsWith(' 00:00:00') && saved.agreed_at.endsWith(' 00:00:00'));
  check('the number on the page is the real one', (await tab.locator('[data-hello]').textContent()).includes(`member no. ${saved.member_no}.`));
  const size = await tab.evaluate(() => { const img = document.querySelector('.member-card img'); return [img.naturalWidth, img.naturalHeight, img.src.slice(0, 14)].join(); });
  check('the picture has the size of a Story', size === '1080,1920,data:image/png', size);
  await tab.locator('.inks [value=blu]').tap();
  await wait(400);
  await tab.tap('[data-share-card]');
  await until('sharing is counted', (e) => one(e) && e[0].detail === 'card', () => events('share'));
  check('share: a real picture and a message', await tab.evaluate(() => window.shared.files[0].type === 'image/png' && window.shared.text.includes('Ummah member no.') && !window.shared.text.includes('7700')));
  const [file] = await Promise.all([tab.waitForEvent('download'), tab.tap('[data-save-card]')]);
  check('save: a picture file', file.suggestedFilename() === 'halalpreneur-member-card.png');
  check('the phone keeps no WhatsApp number', !(await tab.evaluate(() => JSON.stringify(localStorage))).includes('900599') && (await tab.inputValue('.invite [name=contact]')) === '');
  await tab.goto(`${site}/member`);
  await tab.locator('.member-card img').waitFor();
  check('the card is still there later, in the same colour', await tab.locator('.inks [value=blu]').isChecked());
  await tab.goto(`${site}/explore`);
  await tab.tap('[data-wish="Services"]');
  check('a member is not asked again, and finds the card', (await tab.locator('.wish-card').isVisible()) && !(await tab.locator('#invite').isVisible()));
  const visit = await visitOf(tab);
  const contactEvent = events('contact')[0];
  check('the visit is never connected to the contact', contactEvent.visit === '' && contactEvent.created_at.endsWith(' 00:00:00') && contactEvent.detail === 'whatsapp' && !JSON.stringify(sql('SELECT * FROM contacts')).includes(visit));
  await tab.evaluate(() => localStorage.setItem('visit', JSON.stringify({ ...JSON.parse(localStorage.getItem('visit')), last: Date.now() - 31 * 60_000 })));
  await tab.reload();
  check('after 30 quiet minutes the visit number is a new one', (await visitOf(tab)) !== visit);

  title('Searching');
  const second = await newPhone();
  await second.goto(`${site}/explore`);
  await second.locator('[name=q]').pressSequentially('Spaceship', { delay: 60 });
  await until('a search that finds nothing is counted once, with small letters', (e) => one(e) && e[0].detail === 'spaceship' && e[0].results === 0, () => events('search'));
  await second.fill('#need [name=words]', 'Call 98765 43210');
  await second.tap('#need .btn');
  await second.locator('#need [role=status]', { hasText: 'leave out phone numbers' }).waitFor();
  check('a phone number is not taken', !sql('SELECT 1 FROM needs').length);
  await second.fill('#need [name=words]', 'Spaceship');
  await second.tap('#need .btn');
  await second.locator('[data-after]').waitFor();
  await until('one tap tells us what they need, without a name', (n) => one(n) && n[0].words === 'spaceship', () => sql('SELECT * FROM needs'));
  check('then the invite asks about exactly this', (await second.locator('[data-question]').textContent()).includes('someone for “Spaceship”'), await second.locator('[data-question]').textContent());
  await second.fill('[name=q]', '');
  await second.fill('#find-city', 'Hyderabad');
  await second.press('#find-city', 'Enter');
  await until('a city alone is not a search', (e) => one(e), () => events('search'));
  await wait(2200);
  check('the invite knows the city', (await second.locator('[data-question]').textContent()).includes('in Hyderabad?') && (await second.locator('[data-part=ask]').isVisible()));
  await second.tap('[data-part=ask] [data-no]');
  check('“No, thanks” closes it with one tap', !(await second.locator('[data-part=ask]').isVisible()));
  await second.goto(`${site}/b/crumbs-by-sana`);
  await second.tap('.panel .support button');
  await second.locator('.support', { hasText: 'JazakAllahu khairan' }).waitFor();
  await wait(300);
  check('and it does not come back in this visit', !(await second.locator('#invite').isVisible()));

  title('A business page');
  const third = await newPhone();
  await third.goto(`${site}/b/crumbs-by-sana`);
  await until('the open page is counted for this business', (e) => e.filter((x) => x.slug === 'crumbs-by-sana').length === 2, () => events('page'));
  await third.evaluate(() => document.querySelectorAll('[data-order]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault())));
  await third.locator('#order [data-order]').tap();
  await until('the order tap is counted', (e) => one(e) && e[0].slug === 'crumbs-by-sana', () => events('order'));
  await third.tap('.panel .support button');
  await third.locator('[data-part=ask]').waitFor();
  check('support brings the invite', (await third.locator('[data-question]').textContent()) === 'Want to know when we add more like this in Hyderabad?');
  for (const path of ['/', '/member', '/explore?q=xyz', '/b/crumbs-by-sana']) {
    await third.goto(site + path);
    check(`${path}: nothing is wider than the phone`, await third.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await third.context().close();

  title('MAS himself');
  await second.goto(`${site}/admin`);
  await second.fill('#key', adminKey());
  await second.tap('.login .btn');
  await second.locator('.admin-top').waitFor();
  const before = sql('SELECT COUNT(*) AS n FROM events')[0].n;
  await second.goto(`${site}/about`);
  await wait(600);
  check('his own visits are not counted', sql('SELECT COUNT(*) AS n FROM events')[0].n === before);
} catch (error) {
  check('the test stopped here', false, error.message);
}
check('no errors in the browser', !errors.length, errors);
await browser.close();

title('A bad person who skips the pages');
const visit = crypto.randomUUID();
const everything = () => ['events', 'interests', 'contacts', 'needs'].map((table) => sql(`SELECT COUNT(*) AS n FROM ${table}`)[0].n).join();
const tryIt = async (name, path, data, status, more) => {
  const before = everything();
  const answer = await sendJson(site, path, data, more);
  check(`${name}: ${status}, nothing saved`, answer.status === status && everything() === before, [answer.status, await answer.text()]);
};
const person = { name: 'X', city: 'Delhi', by: 'email', contact: 'x@example.com', agree: 'yes', seconds: 60 };
await tryIt('a count without a visit number', '/api/count', { kind: 'page', page: '/' }, 400);
await tryIt('an invented count', '/api/count', { kind: 'contact', visit, detail: 'whatsapp' }, 400);
await tryIt('a page that does not exist', '/api/count', { kind: 'page', page: '/<script>', visit }, 400);
await tryIt('a business that is not live', '/api/count', { kind: 'order', slug: 'nothing-here', visit }, 200);
await tryIt('a count from another website', '/api/count', { kind: 'page', page: '/', visit }, 403, { origin: 'https://bad.example' });
await tryIt('a phone number in the search', '/api/count', { kind: 'search', words: '98765 43210', results: 0, visit }, 200);
await tryIt('an email in the search', '/api/count', { kind: 'search', words: 'me@example.com', results: 0, visit }, 200);
await tryIt('a very long search', '/api/count', { kind: 'search', words: 'x'.repeat(61), results: 0, visit }, 400);
await tryIt('an invented category', '/api/interest', { category: 'Gold', on: true, visit }, 400);
await tryIt('a need without words', '/api/need', { words: ' ', visit }, 400);
await tryIt('a need with an email', '/api/need', { words: 'me@example.com', visit }, 400);
await tryIt('a very long need', '/api/need', { words: 'x'.repeat(61), visit }, 400);
await tryIt('a contact without the tick', '/api/member', { ...person, agree: '' }, 400);
await tryIt('a contact with a wrong email', '/api/member', { ...person, contact: 'x' }, 400);
await tryIt('a contact in 1 second', '/api/member', { ...person, seconds: 1 }, 400);
await tryIt('a contact with the trap field', '/api/member', { ...person, 'leave-empty': 'x' }, 400);
for (const [city, wanted] of [['  bangalore ', 'Bengaluru'], ['new delhi', 'Delhi'], ['98765 43210', '']]) {
  await sendJson(site, '/api/interest', { category: 'Other', on: true, visit, city });
  const got = sql('SELECT city FROM interests WHERE visit = ?', visit);
  check(`city “${city}” becomes “${wanted}”`, got.length === 1 && got[0].city === wanted, got);
}
const first = await sendJson(site, '/api/member', person).then((r) => r.json());
const again = await sendJson(site, '/api/member', person).then((r) => r.json());
check('the same contact again: no hint that it is here already', again.number === first.number + 1 && Object.keys(again).join() === Object.keys(first).join(), [first, again]);

removeMadeUp();
check('all test people are gone', !sql('SELECT 1 FROM contacts').length && liveBusinesses.length === 11);
stop();
console.log(bad ? `\n${bad} problem(s)` : '\nAll good: people can tell what they want, and nobody is followed.');
process.exit(bad ? 1 : 0);
