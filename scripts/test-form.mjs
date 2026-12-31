// Tests the founder form like a real founder on a phone, and like a bad person who skips the form.
// Run it with: npm run test:form   (after npm run setup)
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { load, startSite } from './local-site.mjs';

globalThis.testSettings = {};
const { checkListing, readLink, readPhone, readPrice, linkKinds } = await load('src/data/listing.ts');
const { tellMas } = await load('src/server/notify.ts');
const { dailyEmail, introEmail, reportEmail } = await load('src/data/email.ts');
const { productMessage, withCity } = await load('src/data/order.ts');
const { robotCheck } = await load('src/server/spam.ts');

const root = execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim();
const { chromium } = createRequire(root + '/')('playwright');
const site = 'http://localhost:4333';
const shots = process.env.SHOTS; // a folder for screenshots, if you want them

let bad = 0;
// Two parts run at the same time, so each one keeps its own lines and prints them at the end.
const newReport = () => {
  const lines = [];
  return {
    title: (text) => lines.push('\n' + text),
    check: (name, ok, more = '') => {
      if (!ok) bad++;
      lines.push(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
    },
    print: () => console.log(lines.join('\n')),
  };
};
const { title, check, print } = newReport();
// The local database is a file. We open it directly to see what was really saved.
const folder = '.cloudflare/state/v3/d1/miniflare-D1DatabaseObject';
const dbFile = readdirSync(folder).find((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite');
const sql = (text) => {
  const db = new DatabaseSync(`${folder}/${dbFile}`);
  try {
    return db.prepare(text).all();
  } finally {
    db.close();
  }
};

// ---------- 1. The rules ----------
title('The rules');
for (const [typed, wanted] of [['98765 43210', '+919876543210'], ['09876543210', '+919876543210'], ['+91 098765 43210', '+919876543210'], ['+971 50 123 4567', '+971501234567'], ['0044 20 7946 0000', '+442079460000'], ['0501234567', ''], ['12345', ''], ['call me', '']])
  check(`phone "${typed}"`, readPhone(typed) === wanted, readPhone(typed));
const instagram = linkKinds.find((l) => l.key === 'instagram');
for (const [typed, kind, wanted] of [['@crumbs.by.sana', instagram, 'https://www.instagram.com/crumbs.by.sana/'], ['instagram.com/sana', instagram, 'https://instagram.com/sana'], ['facebook.com/sana', instagram, ''], ['https://instagram.com.bad.site/x', instagram, ''], ['www.shop.com', {}, 'https://www.shop.com/'], ['http://shop.com/a', {}, 'https://shop.com/a'], ['javascript:alert(1)', {}, ''], ['data:text/html,hi', {}, ''], ['https://a:b@shop.com', {}, ''], ['my shop', {}, ''], ['shop', {}, '']])
  check(`link "${typed}"`, readLink(typed, kind) === wanted, readLink(typed, kind));
check('price 1200', readPrice('1200') === '₹1,200' && readPrice('AED 40') === 'AED 40');
const about = (text) => checkListing({ about: text }).errors.about;
const cake1 = productMessage({ name: 'Crumbs', stage: 'Launched', orderBy: 'whatsapp', orderTo: '' }, { name: 'Cake, City: X', price: '₹650' }, 'Pune');
check('“Order this” says the product, the price and the city', cake1.endsWith('\n\nCake, City: X\nPrice: ₹650\nCity: Pune'), cake1);
check('another city changes only the last line', withCity(cake1, "$& O'Hara").endsWith("\nCake, City: X\nPrice: ₹650\nCity: $& O'Hara"), withCity(cake1, "$& O'Hara"));
const waits = (count, days, one = 'new rating') => ({ one, many: one + 's', count, days });
check('daily email: nothing waits, no email', dailyEmail([waits(0, 0)], 'https://x.com') === null);
const daily = dailyEmail([waits(3, 2), waits(1, 0, 'report'), waits(0, 0, 'investor request')], 'https://x.com/');
check('daily email: what waits and how long', daily.subject === 'Waiting for you: 3 new ratings, 1 report' && daily.text.includes('4 things to do') && daily.text.includes('the oldest waits 2 days') && daily.text.includes('https://x.com/admin\n') && !daily.text.includes('investor'), daily.text);
check('without our address: no broken button', !dailyEmail([waits(3, 2)], '').html.includes('<a '));
check('report and investor email open the messages in admin', [reportEmail({ name: 'A <b>', city: 'Pune' }, 'https://x.com'), introEmail({ business: '', category: '' }, 'https://x.com')].every((e) => e.html.includes('admin?open=messages') && !e.html.includes('<b>')));
check('phone number in a public text is stopped', !!about('Call 98765 43210 now'));
check('food licence and big numbers are fine', !about('FSSAI 12345678901234, 1,20,00,000 plates, 2019-2024'), about('FSSAI 12345678901234, 1,20,00,000 plates, 2019-2024'));

// ---------- With keys (we pretend to be Resend and Turnstile, nothing really goes out) ----------
title('When MAS adds the keys');
const realFetch = globalThis.fetch;
let asked;
const pretendAnswer = (status, data) => (globalThis.fetch = async (url, options) => { asked = { url, options }; return Response.json(data, { status }); });
const example = { ref: 'HP-222222', name: 'A <script> & Co', category: 'Other', city: 'Pune' };
let preview;
testSettings.PHOTOS = { put: async (key, value) => (preview = JSON.parse(value)) };
check('no key: keeps a preview, sends nothing', (await tellMas(example, 'https://x.com')) === false && preview.subject.includes('A <script> & Co') && !asked);
check('typed code can’t run in the email', !preview.html.includes('<script>'));
Object.assign(testSettings, { RESEND_API_KEY: 'test-key', NOTIFY_EMAIL: 'mas@example.com' });
pretendAnswer(200, { id: '1' });
check('with a key: the email goes to MAS', (await tellMas(example, 'https://x.com')) === true && asked.url === 'https://api.resend.com/emails' && JSON.parse(asked.options.body).to[0] === 'mas@example.com');
pretendAnswer(500, {});
check('Resend is broken: we know it did not go out', (await tellMas(example, 'https://x.com')) === false);
Object.assign(testSettings, { TURNSTILE_SITE_KEY: 'a', TURNSTILE_SECRET_KEY: 'b' });
check('Turnstile: no answer is stopped', (await robotCheck({ seconds: 60 }, '')) !== '');
pretendAnswer(200, { success: false });
check('Turnstile: a robot is stopped', (await robotCheck({ seconds: 60 }, 'token')) !== '');
pretendAnswer(200, { success: true });
check('Turnstile: a person is fine', (await robotCheck({ seconds: 60 }, 'token')) === '');
globalThis.fetch = async () => { throw new Error('down'); };
check('Turnstile is down: a founder can still send', (await robotCheck({ seconds: 60 }, 'token')) === '');
globalThis.fetch = realFetch;

// ---------- Start the website and a phone ----------
const { stop } = await startSite(4333);
const cleanUp = () => sql("DELETE FROM businesses WHERE founder LIKE 'Test %'");
cleanUp();
print();

async function likeAFounder() {
const { title, check, print } = newReport();
const browser = await chromium.launch();
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await phone.newPage();
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));
const photo = (n) => (shots ? page.screenshot({ path: `${shots}/${n}.png` }) : null);
const next = () => page.click('#next');
const at = () => page.locator('#where').textContent();
const errorOf = (q) => page.locator(`[data-q="${q}"] .error`).first().textContent();
const pick = (name, value) => page.locator(`input[name="${name}"][value="${value}"]`).check();
const noSideScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// A 4000 x 3000 photo with a hidden place inside, like phones make
const drawn = await page.evaluate(async () => {
  const c = Object.assign(document.createElement('canvas'), { width: 4000, height: 3000 });
  const p = c.getContext('2d');
  for (let i = 0; i < 9000; i++) { p.fillStyle = `hsl(${(i * 47) % 360} 70% 55%)`; p.fillRect((i * 97) % 4000, (i * 61) % 3000, 140, 90); }
  const text = (type) => c.toDataURL(type, 0.95).split(',')[1];
  const big = text('image/jpeg');
  p.clearRect(0, 0, 4000, 3000); p.fillStyle = '#117A50'; p.fillRect(1500, 1000, 1000, 1000);
  return { big, logo: text('image/png') };
});
const jpg = Buffer.from(drawn.big, 'base64');
const secret = Buffer.from('Exif\0\0GPS-SECRET-PLACE');
const withPlace = Buffer.concat([jpg.subarray(0, 2), Buffer.from([0xff, 0xe1, 0, secret.length + 2]), secret, jpg.subarray(2)]);
const file = (name, buffer, mimeType = 'image/jpeg') => ({ name, buffer, mimeType });
const cake = readFileSync('test-data/photos/sample-cake.jpg');

// ---------- 2. Missing answers ----------
title('Missing answers');
await page.goto(site + '/list/form');
await next();
check('stays on step 1', (await at()).startsWith('Step 1'), await at());
check('says what is missing', (await errorOf('founder')) === 'Please write your name.', await errorOf('founder'));
check('the first empty box is ready to type', await page.evaluate(() => document.activeElement.id === 'founder'));
await photo('1-missing');
await page.fill('#founder', 'Test Sana Mirza');
check('the message goes away while typing', await page.locator('[data-q="founder"] .error').isHidden());
await page.fill('#whatsapp', '12345');
await page.locator('#email').focus();
check('a wrong number is told at once', (await errorOf('whatsapp')).startsWith('Please check this number'));
await page.fill('#whatsapp', '98765 43210');
check('shows the number like we read it', (await page.locator('[data-echo="whatsapp"]').textContent()) === 'I read it as +91 98765 43210');
await page.fill('#email', 'test@example.com');

// ---------- 3. Wrong files ----------
title('Wrong files');
const founderPhoto = page.locator('[data-picker="founderPhoto"] input');
const waitPhoto = (q) => page.waitForFunction((q) => document.querySelector(`[data-q="${q}"] [data-busy]`).hidden, q);
await founderPhoto.setInputFiles(file('price-list.jpg', Buffer.from('this is only text')));
await waitPhoto('founderPhoto');
check('a text file with a photo name', (await errorOf('founderPhoto')).includes('not a photo'), await errorOf('founderPhoto'));
await founderPhoto.setInputFiles(file('broken.jpg', withPlace.subarray(0, 300)));
await waitPhoto('founderPhoto');
check('a broken photo', (await errorOf('founderPhoto')).includes('does not open'), await errorOf('founderPhoto'));
await photo('2-wrong-file');
await founderPhoto.setInputFiles(file('me.jpg', withPlace));
await page.waitForSelector('[data-q="founderPhoto"] .shots img');
check('a good photo is taken', await page.locator('[data-q="founderPhoto"] .error').isHidden());
await next();

// ---------- 4. Very long text ----------
title('Very long text');
await page.fill('#name', 'W'.repeat(51));
await page.fill('#line', 'Cakes '.repeat(40));
await next();
check('a name that is 1 letter too long', (await errorOf('name')).includes('1 letter shorter'), await errorOf('name'));
check('a line that is too long', (await errorOf('line')).includes('letters shorter'), await errorOf('line'));
await page.fill('#name', 'W'.repeat(50));
await page.fill('#line', 'M'.repeat(90));
check('the form is not wider than the phone', await noSideScroll());
await page.click('.buttons [data-look]');
check('the live page is not wider than the phone', await page.evaluate(() => { const d = document.getElementById('look'); return d.scrollWidth <= d.clientWidth; }));
await photo('3-long-live-page');
await page.click('#look form button');
await page.fill('#name', "Crumbs <b>by</b> Sana's");
await page.fill('#line', 'Birthday cakes and desserts, baked at home');
await page.selectOption('#category', 'Food and drinks');
await page.fill('#city', 'Hyderabad');
await page.fill('#region', 'Telangana');
await photo('4-business');
await next();

// ---------- 5. Saving on the phone, and the Back button ----------
title('Saving on the phone');
await page.goBack();
check('the Back button of the phone goes one step back', (await at()).startsWith('Step 2'), await at());
await next();
await pick('sellsIn', 'my city');
// A real founder needs some minutes. We say the form was opened a minute ago, so we do not have to wait.
await page.evaluate(() => {
  const draft = JSON.parse(localStorage.getItem('hp-listing'));
  localStorage.setItem('hp-listing', JSON.stringify({ ...draft, startedAt: Date.now() - 60_000 }));
});
await page.reload();
check('after closing, the same step opens', (await at()).startsWith('Step 3'), await at());
check('the answers are still there', (await page.inputValue('#name')) === "Crumbs <b>by</b> Sana's" && (await page.isChecked('input[value="my city"]')));
await page.waitForSelector('[data-q="founderPhoto"] .shots img', { state: 'attached' });
check('the photo is still there', true);
await pick('stage', 'Launched');
await page.fill('#about', 'x'.repeat(5000));
check('the counter says how much is too much', (await page.locator('[data-q="about"] .counter').textContent()).includes('4400 too many'));
await next();
check('stays on step 3', (await at()).startsWith('Step 3'));
const story = 'I bake fresh cakes for birthdays and nikahs.\n\n\n\nنیا کیک 🎂 हर दिन. No eggs if you ask.';
await page.fill('#about', story);
await page.fill('#since', '2022');
await photo('5-more');
await next();
await page.fill('#product1', 'Custom birthday cake, 1 kg');
await next();
check('a product without a price', (await errorOf('product1')).startsWith('Please add a price'));
await page.fill('#price1', '1200');
check('the photo comes only after a product has a name', await page.locator('[data-q="productPhoto1"]').isVisible() && !(await page.locator('[data-q="productPhoto2"]').isVisible()));
await page.locator('[data-picker="productPhoto1"] input').setInputFiles(file('cake.jpg', cake));
await page.waitForSelector('[data-q="productPhoto1"] .shots img');
await page.fill('#product2', 'Wedding cakes');
await page.fill('#price2', 'Ask for price');
await page.fill('#searchWords', 'birthday cake, janamdin ka cake');
await page.fill('#offer', '10% off your first cake with code HP10');
await photo('6-products');
await next();
await pick('orderBy', 'whatsapp');
await page.click('#same-number');
check('one tap uses the own number', (await page.inputValue('#orderTo')) === '98765 43210');
await pick('orderBy', 'website');
check('a number is not kept as a link', (await page.inputValue('#orderTo')) === '');
await pick('orderBy', 'whatsapp');
await page.fill('#orderTo', '91234 56780');
await page.fill('#deliversTo', 'All of Hyderabad');
await page.fill('#payBy', 'UPI: sana@okbank');
await page.fill('#howToOrder', 'Order 2 days before.');
await next();
check('a UPI ID stays private', (await errorOf('payBy')).length > 5 && (await at()).startsWith('Step 5'), await errorOf('payBy'));
await page.fill('#payBy', 'UPI or cash');
await photo('7-order');
await next();
await page.locator('[data-picker="photos"] input').setInputFiles([...Array.from({ length: 6 }, (_, i) => file(`cake${i}.jpg`, i ? cake : withPlace))]);
await page.waitForFunction(() => document.querySelectorAll('[data-q="photos"] .shots img').length === 5);
await waitPhoto('photos');
check('6 photos: takes 5 and says so', (await errorOf('photos')).includes('up to 5'), await errorOf('photos'));
await page.click('[aria-label="Make photo 2 the first"]');
await page.click('[aria-label="Remove photo 5"]');
check('remove and change the order', (await page.locator('[data-q="photos"] .shots img').count()) === 4);
await page.locator('[data-picker="logo"] input').setInputFiles(file('logo.png', Buffer.from(drawn.logo, 'base64'), 'image/png'));
await page.waitForSelector('[data-q="logo"] .shots img');
await photo('8-photos');
await next();
await page.fill('#link-instagram', 'facebook.com/sana');
await next();
check('a Facebook link under Instagram', (await errorOf('link-instagram')).includes('not a Instagram') || (await errorOf('link-instagram')).includes('Instagram'), await errorOf('link-instagram'));
await page.fill('#link-instagram', '@crumbsbysana');
await page.fill('#link-website', 'http://crumbs.example.com');
await photo('9-links');
await next();
await pick('lookingFor', 'Customers');
await pick('lookingFor', 'Advice');
await page.fill('#proof', '1,200 cakes delivered');
await pick('investors', 'yes');
await page.selectOption('#revenue', '₹50,000 to ₹1 lakh');
await photo('10-growing');
await next();
await photo('11-check');
await next();
check('the 4 ticks are needed', (await errorOf('promises')).startsWith('Please tick all 4'));
for (const n of [1, 2, 3, 4]) await page.check(`input[name="promise${n}"]`);
await page.locator('.sheet [data-look]').click();
check('typed code is only text on the live page', (await page.locator('#live [data-show="name"]').textContent()) === "Crumbs <b>by</b> Sana's");
check('the live page has “Order this”, the product photo and only the points with an answer', (await page.locator('#live [data-products] .btn').count()) === 2 && (await page.locator('#live [data-products] img').count()) === 1 && (await page.locator('#live [data-facts] dt').allTextContents()).join() === 'Delivery area,How to pay,Good to know', await page.locator('#live [data-facts]').textContent());
if (shots) await page.locator('#live').screenshot({ path: `${shots}/12-live.png` });
await page.click('#look form button');
await page.click('[data-go="1"]');
check('"Change" opens the right step', (await at()).startsWith('Step 2'));
await next();
check('"Done" comes back to the end', (await at()).startsWith('Step 9'), await at());

// ---------- 6. Sending ----------
title('Sending');
await phone.setOffline(true);
await next();
await page.waitForSelector('#problem:not([hidden])');
check('without internet: a kind message', (await page.locator('#problem').textContent()).includes('no internet'), await page.locator('#problem').textContent());
await phone.setOffline(false);
// The form arrives, but the answer gets lost on the way back. Then the founder taps Send again.
let sent;
await page.route('**/api/list', async (route) => {
  if (sent || route.request().method() !== 'POST') return route.continue();
  sent = route.request().postDataBuffer();
  await route.fetch();
  await route.abort();
});
await next();
await page.waitForFunction(() => document.getElementById('problem').textContent.includes('did not go through'));
await next();
await page.waitForURL('**/list/thanks?ref=*');
const ref = await page.locator('#ref').textContent();
check('the thank-you page shows a number', /^HP-[2-9A-Z]{6}$/.test(ref), ref);
check('the thank-you page shows the name', (await page.locator('#who').textContent()) === "Crumbs <b>by</b> Sana's");
await photo('13-thanks');
const rows = sql("SELECT * FROM businesses WHERE founder = 'Test Sana Mirza'");
const b = rows[0] ?? {};
check('sent twice, saved once', rows.length === 1, rows.length);
check('same number in the database, status new', b.ref === ref && b.status === 'new', [b.ref, b.status]);
check('private answers are in private places', b.private_whatsapp === '+919876543210' && b.private_email === 'test@example.com' && b.private_revenue === '₹50,000 to ₹1 lakh', b);
check('public answers', b.search_words === 'birthday cake, janamdin ka cake' && b.order_to === '+919123456780' && b.since === 2022 && b.open_to_investors === 1 && b.sells_in === 'my city');
check('all languages, and one empty line', b.about === 'I bake fresh cakes for birthdays and nikahs.\n\nنیا کیک 🎂 हर दिन. No eggs if you ask.', b.about);
check('products, and the photo is with the right one', /^\[\{"name":"Custom birthday cake, 1 kg","price":"₹1,200","photo":"HP-\w+\/[\da-f-]{36}"\},\{"name":"Wedding cakes","price":"Ask for price"\}\]$/.test(b.products), b.products);
check('the buying facts', b.delivers_to === 'All of Hyderabad' && b.pay_by === 'UPI or cash' && b.ready_in === '' && b.returns === '', b);
check('links', JSON.parse(b.links ?? '[]').map((l) => l.url).join() === 'https://www.instagram.com/crumbsbysana/,https://crumbs.example.com/', b.links);
check('photos', JSON.parse(b.photos ?? '[]').length === 4 && !!b.logo && !!b.founder_photo && b.photos_missing === 0, b.photos);
check('nothing is on the public website yet', sql("SELECT count(*) AS n FROM live_businesses WHERE founder LIKE 'Test %'")[0].n === 0);
check('the original photo had a hidden place', withPlace.includes('GPS-SECRET'));
check('the sent photos have no hidden place', !sent.includes('GPS-SECRET'));
check('the whole form with 6 photos is small', sent.length < 1_700_000, sent.length);
check(`(${(withPlace.length / 1e6).toFixed(1)} MB photo, whole form ${(sent.length / 1e6).toFixed(2)} MB)`, true);
await page.goto(site + '/test/email');
check('the email shows the business', (await page.locator('#subject').textContent()) === "New business: Crumbs <b>by</b> Sana's (Hyderabad)");
check('the test page shows all 4 emails', (await page.locator('.email').count()) === 4);
check('the email holds nothing private', !/98765|91234|example\.com\/?"?>|test@|50,000/.test(await page.locator('#email').textContent()));
await photo('14-email');
await page.goto(site + '/list/form');
check('after sending the form is empty', (await page.inputValue('#founder')) === '' && (await at()).startsWith('Step 1'));

check('no errors on the pages', pageErrors.length === 0, pageErrors);
await browser.close();
print();
}

// ---------- 7. A bad person who skips the form ----------
async function likeARobot() {
const { title, check, print } = newReport();
title('Skipping the form');
let person = 0;
async function post(change = {}, files = {}, address = `10.0.0.${++person}`) {
  const answers = { founder: 'Test Robot', whatsapp: '9876543210', name: 'Robot', line: 'x', category: 'Other', city: 'Pune', region: 'MH', sellsIn: 'online', stage: 'Idea', about: 'x', orderBy: 'phone', orderTo: '9876543210', investors: 'no', promise1: 'yes', promise2: 'yes', promise3: 'yes', promise4: 'yes', sendId: crypto.randomUUID(), seconds: 90, ...change };
  const body = new FormData();
  body.set('answers', JSON.stringify(answers));
  for (const [name, bytes] of Object.entries(files)) body.set(name, new Blob([bytes], { type: 'image/jpeg' }), 'a.jpg');
  const r = await fetch(site + '/api/list', { method: 'POST', body, headers: { origin: site, 'cf-connecting-ip': address } });
  return { status: r.status, ...(await r.json().catch(() => ({}))) };
}
const cake = readFileSync('test-data/photos/sample-cake.jpg');
const heavy = Buffer.concat([cake, Buffer.alloc(700_000)]);
const refused = async (name, change, files, field) => {
  const r = await post(change, files);
  check(name, r.status === 400 && (!field || r.errors?.[field]), r);
};
await refused('the trap field', { 'leave-empty': 'hi' });
await refused('sent after 3 seconds', { seconds: 3 });
await refused('no time at all', { seconds: undefined });
await refused('an empty name', { name: '   ' }, {}, 'name');
await refused('a name that is a list, not text', { name: ['a'] }, {}, 'name');
await refused('5000 letters', { about: 'x'.repeat(5000) }, {}, 'about');
await refused('a category that does not exist', { category: 'Casino' }, {}, 'category');
await refused('a bad order link', { orderBy: 'website', orderTo: 'javascript:alert(1)' }, {}, 'orderTo');
await refused('a WhatsApp number hidden in a link', { 'link-other': 'wa.me/919876543210' }, {}, 'link-other');
await refused('a missing tick', { promise4: '' }, {}, 'promises');
await refused('a text file as photo', {}, { 'photo1-big': 'text', 'photo1-small': 'text' }, 'photo1');
await refused('only one of the two sizes', {}, { 'logo-big': cake }, 'logo');
await refused('a photo that is too heavy', {}, { 'photo1-big': heavy, 'photo1-small': cake }, 'photo1');
await refused('a wrong send number', { sendId: "x' OR 1=1 --" });
const trick = "Robert'); DROP TABLE businesses;--";
check('a name with database commands is only a name', (await post({ name: trick })).status === 200 && sql("SELECT name FROM businesses WHERE founder = 'Test Robot'")[0]?.name === trick);
const id = crypto.randomUUID();
const twice = await Promise.all([post({ sendId: id }), post({ sendId: id })]);
check('two at the same moment: one number', twice[0].ref && twice[0].ref === twice[1].ref, twice);
const other = await fetch(site + '/api/list', { method: 'POST', body: new URLSearchParams({ answers: '{}' }), headers: { origin: 'https://bad.example' } });
check('another website can’t send the form', other.status === 403, other.status);
const many = [];
for (let i = 0; i < 12; i++) many.push((await post({ seconds: 1 }, {}, '10.9.9.9')).status);
check('more than 10 in a minute are stopped', many.at(-1) === 429, many);

print();
}

const crash = (error) => { bad++; console.error(error); };
await Promise.all([likeAFounder().catch(crash), likeARobot().catch(crash)]);
cleanUp();
stop();
console.log(bad ? `\n${bad} problem(s).` : '\nEverything passed.');
process.exit(bad ? 1 : 0);
