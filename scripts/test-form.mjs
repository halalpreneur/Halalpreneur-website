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
const running = [];
const newReport = () => {
  const lines = [];
  running.push(lines);
  return {
    title: (text) => lines.push('\n' + text),
    check: (name, ok, more = '') => {
      if (!ok) bad++;
      lines.push(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
    },
    print: () => { console.log(lines.join('\n')); lines.length = 0; },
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
const dark = await page.evaluate(() => {
  const c = Object.assign(document.createElement('canvas'), { width: 900, height: 900 });
  const p = c.getContext('2d');
  for (let i = 0; i < 81; i++) { p.fillStyle = `rgb(${20 + (i * 7) % 60} ${15 + (i * 11) % 45} ${10 + (i * 5) % 40})`; p.fillRect((i % 9) * 100, Math.floor(i / 9) * 100, 100, 100); }
  return c.toDataURL('image/jpeg', 0.9).split(',')[1];
});

// ---------- 2. Missing answers ----------
title('Missing answers');
await page.goto(site + '/list/form');
await next();
check('stays on step 1', (await at()) === 'Step 1 of 4', await at());
check('says what is missing', (await errorOf('name')).startsWith('Please'), await errorOf('name'));
check('the first empty box is ready to type', await page.evaluate(() => document.activeElement.id === 'name'));
await photo('1-missing');
await page.fill('#name', 'Test');
check('the message goes away while typing', await page.locator('[data-q="name"] .error').isHidden());

// ---------- 3. Very long text ----------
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
await page.fill('#city', 'A village nobody knows');
await next();
check('an unknown city: asks for the state', await page.locator('#region').isVisible() && !!(await errorOf('region')), await errorOf('region'));
await page.fill('#city', '');
await page.locator('#city').pressSequentially('hyder');
await page.locator('.cities li').first().tap();
check('a tapped city knows its state', (await page.inputValue('#city')) === 'Hyderabad' && !(await page.locator('#region').isVisible()));
await photo('4-business');
await next();

// ---------- 4. The photo ----------
title('The photo');
await next();
check('without a photo it stays here and says why', (await at()) === 'Step 2 of 4' && (await errorOf('photos')).includes('one photo'), await errorOf('photos'));
const shop = page.locator('[data-picker="photos"] input');
const waitPhoto = (q) => page.waitForFunction((q) => document.querySelector(`[data-q="${q}"] [data-busy]`).hidden, q);
await shop.setInputFiles(file('price-list.jpg', Buffer.from('this is only text')));
await waitPhoto('photos');
check('a text file with a photo name', (await errorOf('photos')).includes('not a photo'), await errorOf('photos'));
await shop.setInputFiles(file('broken.jpg', withPlace.subarray(0, 300)));
await waitPhoto('photos');
check('a broken photo', (await errorOf('photos')).includes('does not open'), await errorOf('photos'));
await photo('2-wrong-file');
const count = () => page.locator('[data-q="photos"] .shots img').count();
const bright = () => page.evaluate(async () => {
  const image = document.querySelector('[data-q="photos"] .shots img');
  await image.decode();
  const c = Object.assign(document.createElement('canvas'), { width: 20, height: 20 }).getContext('2d');
  c.drawImage(image, 0, 0, 20, 20);
  const d = c.getImageData(0, 0, 20, 20).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
  return sum / 400;
});
await shop.setInputFiles(file('dark.jpg', Buffer.from(dark, 'base64')));
await page.waitForSelector('[data-q="photos"] .shots img');
await waitPhoto('photos');
const before = await bright();
check('a dark photo is noticed', await page.getByText('This photo looks dark').isVisible());
await page.getByRole('button', { name: 'Make it brighter' }).tap();
await page.getByRole('button', { name: 'Undo brighter' }).waitFor();
const after = await bright();
check('one tap makes it brighter', after > before + 40, [before, after]);
await photo('4-brighter');
await page.getByRole('button', { name: 'Undo brighter' }).tap();
await page.getByRole('button', { name: 'Make it brighter' }).waitFor();
check('and back', Math.abs((await bright()) - before) < 3);
await page.click('[aria-label="Remove photo 1"]');
await shop.setInputFiles([...Array.from({ length: 6 }, (_, i) => file(`cake${i}.jpg`, i ? cake : withPlace))]);
await page.waitForFunction(() => document.querySelectorAll('[data-q="photos"] .shots img').length === 5);
await waitPhoto('photos');
check('6 photos: takes 5 and says so', (await errorOf('photos')).includes('up to 5'), await errorOf('photos'));
check('a photo with good light is left alone', !(await page.locator('.shots li', { has: page.locator('[aria-label="Remove photo 3"]') }).getByText('looks dark').count()));
await page.click('[aria-label="Make photo 2 the first"]');
await page.click('[aria-label="Remove photo 5"]');
check('remove and change the order', (await count()) === 4);
await page.fill('#product1', 'Custom birthday cake, 1 kg');
await next();
check('a product without a price', (await errorOf('product1')).startsWith('Please add a price'));
await page.fill('#price1', '1200');
await photo('5-photo');
await next();

// ---------- 5. Orders, and saving on the phone ----------
title('Orders, and saving on the phone');
await page.goBack();
check('the Back button of the phone goes one step back', (await at()) === 'Step 2 of 4', await at());
await next();
await pick('sellsIn', 'my city');
await page.fill('#orderTo', '12345');
await page.locator('#orderTo').blur();
check('a wrong number is told at once', (await errorOf('orderTo')).startsWith('Please check this number'), await errorOf('orderTo'));
await page.fill('#orderTo', '91234 56780');
check('shows the number like we read it', (await page.locator('[data-echo="orderTo"]').textContent()) === 'We read it as +91 91234 56780');
check('WhatsApp: nobody types a number twice', !(await page.locator('#whatsapp').isVisible()));
await pick('orderBy', 'website');
check('a number is not kept as a link', (await page.inputValue('#orderTo')) === '');
check('with a website I ask for a private number', await page.locator('#whatsapp').isVisible());
await pick('orderBy', 'whatsapp');
await page.fill('#orderTo', '91234 56780');
await page.click('#other-number');
await page.fill('#whatsapp', '98765 43210');
await photo('6-order');
// A real founder needs some minutes. We say the form was opened a minute ago, so we do not have to wait.
await page.evaluate(() => {
  const draft = JSON.parse(localStorage.getItem('hp-listing'));
  localStorage.setItem('hp-listing', JSON.stringify({ ...draft, startedAt: Date.now() - 60_000 }));
});
await page.reload();
check('after closing, the same step opens', (await at()) === 'Step 3 of 4', await at());
check('the answers are still there', (await page.inputValue('#name')) === "Crumbs <b>by</b> Sana's" && (await page.isChecked('input[value="my city"]')) && (await page.inputValue('#whatsapp')) === '98765 43210');
await page.waitForSelector('[data-q="photos"] .shots img', { state: 'attached' });
check('the photos are still there', (await count()) === 4);
await next();
check('step 4 is the last one', (await at()) === 'Step 4 of 4', await at());
check('says what is public and what is private', (await page.locator('#public-order').textContent()).includes('+919123456780') && (await page.locator('#private-answers').textContent()) === '+919876543210', await page.locator('.who').textContent());
await next();
check('name and ticks are needed', !!(await errorOf('founder')) && (await errorOf('promises')).startsWith('Please tick all 4'));
await page.fill('#founder', 'Test Sana Mirza');
for (const n of [1, 2, 3, 4]) await page.check(`input[name="promise${n}"]`);
await photo('7-check');

// ---------- The extra answers ----------
title('More answers, if the founder likes');
const open = async (step) => { await page.click(`[data-go="${step}"]`); check(`part ${step} opens`, (await at()) === 'Extra, if you like', await at()); };
await open(4);
check('the photo comes only after a product has a name', await page.locator('[data-q="productPhoto1"]').isVisible() && !(await page.locator('[data-q="productPhoto2"]').isVisible()));
await page.locator('[data-picker="productPhoto1"] input').setInputFiles(file('cake.jpg', cake));
await page.waitForSelector('[data-q="productPhoto1"] .shots img');
await page.fill('#product2', 'Wedding cakes');
await page.fill('#price2', 'Ask for price');
await page.fill('#searchWords', 'birthday cake, janamdin ka cake');
await page.fill('#offer', '10% off your first cake with code HP10');
await photo('8-products');
await next();
check('"Done" comes back to the end', (await at()) === 'Step 4 of 4', await at());
await open(5);
await page.fill('#deliversTo', 'All of Hyderabad');
await page.fill('#payBy', 'UPI: sana@okbank');
await page.fill('#howToOrder', 'Order 2 days before.');
await next();
check('a UPI ID stays private', (await errorOf('payBy')).length > 5 && (await at()) === 'Extra, if you like', await errorOf('payBy'));
await page.fill('#payBy', 'UPI or cash');
await next();
await open(6);
await page.fill('#about', 'x'.repeat(5000));
check('the counter says how much is too much', (await page.locator('[data-q="about"] .counter').textContent()).includes('4400 too many'));
await next();
check('too long: stays here', (await at()) === 'Extra, if you like');
await page.fill('#about', 'I bake fresh cakes for birthdays and nikahs.\n\n\n\nنیا کیک 🎂 हर दिन. No eggs if you ask.');
await page.locator('[data-picker="founderPhoto"] input').setInputFiles(file('me.jpg', withPlace));
await page.waitForSelector('[data-q="founderPhoto"] .shots img');
await page.fill('#proof', '1,200 cakes delivered');
await page.fill('#since', '2022');
await next();
await open(7);
await page.locator('[data-picker="logo"] input').setInputFiles(file('logo.png', Buffer.from(drawn.logo, 'base64'), 'image/png'));
await page.waitForSelector('[data-q="logo"] .shots img');
await page.fill('#link-instagram', 'facebook.com/sana');
await next();
check('a Facebook link under Instagram', (await errorOf('link-instagram')).includes('Instagram'), await errorOf('link-instagram'));
await page.fill('#link-instagram', '@crumbsbysana');
await page.fill('#link-website', 'http://crumbs.example.com');
await next();
await open(8);
await pick('lookingFor', 'Customers');
await pick('lookingFor', 'Advice');
await pick('investors', 'yes');
await page.fill('#email', 'test@example.com');
await page.selectOption('#revenue', '₹50,000 to ₹1 lakh');
await next();
check('email and income are told as private', (await page.locator('#private-answers').textContent()).includes('test@example.com'));
await page.locator('.sheet [data-look]').click();
check('typed code is only text on the live page', (await page.locator('#live [data-show="name"]').textContent()) === "Crumbs <b>by</b> Sana's");
check('the live page has “Order this”, the product photo and only the points with an answer', (await page.locator('#live [data-products] .btn').count()) === 2 && (await page.locator('#live [data-products] img').count()) === 1 && (await page.locator('#live [data-facts] dt').allTextContents()).join() === 'Delivery area,How to pay,Good to know', await page.locator('#live [data-facts]').textContent());
if (shots) await page.locator('#live').screenshot({ path: `${shots}/12-live.png` });
await page.click('#look form button');
await page.click('[data-go="0"]');
check('"Change" opens the right step', (await at()) === 'Step 1 of 4');
await next();
check('and "Done" comes back', (await at()) === 'Step 4 of 4', await at());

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
check('after sending the form is empty', (await page.inputValue('#name')) === '' && (await at()).startsWith('Step 1'));

// ---------- 7. The short way: a home baker who gives only what is needed, then adds more with the own link ----------
title('Only the short form');
await page.goto(site + '/list/form');
const began = Date.now();
await page.fill('#name', 'Test Ammi’s Cakes');
await page.fill('#line', 'Fresh cakes for birthdays');
await page.selectOption('#category', 'Food and drinks');
await page.locator('#city').pressSequentially('kozhi');
await page.locator('.cities li').first().tap();
await next();
await page.locator('[data-picker="photos"] input').setInputFiles(file('cake.jpg', cake));
await page.waitForSelector('[data-q="photos"] .shots img');
await next();
await page.fill('#orderTo', '+44 7700 900123');
await pick('sellsIn', 'my city');
await next();
await page.fill('#founder', 'Test Shabana');
for (const n of [1, 2, 3, 4]) await page.check(`input[name="promise${n}"]`);
check('nothing private was asked', (await page.locator('#private-answers').textContent()).startsWith('Nothing'));
await page.waitForTimeout(Math.max(0, 16_000 - (Date.now() - began))); // robots are faster than 15 seconds
await next();
await page.waitForURL('**/list/thanks?ref=*');
const short = () => sql("SELECT * FROM businesses WHERE founder = 'Test Shabana'")[0] ?? {};
let s = short();
check('10 answers and 1 photo are enough', s.status === 'new' && s.region === 'Kerala' && s.stage === 'Launched' && s.open_to_investors === 0 && s.about === '' && JSON.parse(s.photos).length === 1, s);
check('MAS can write to the order number', s.private_whatsapp === '+447700900123' && s.order_to === '+447700900123');
check('no “Add more” link for other people', !/\/my\/[\da-f]{24}|list\/more/.test(await fetch(site + '/list/thanks').then((r) => r.text())));

title('Add more, with the own link');
await page.click('#add-more');
await page.waitForURL(`**/my/${s.more_code}/change`);
const html = await fetch(page.url()).then((r) => r.text());
check('the page behind the link shows no number and nothing private', !/900123|private_|name="(email|revenue|whatsapp|orderTo)"/.test(html));
check('search engines do not keep it', /noindex/.test(html));
await page.fill('#product1', 'Birthday cake, 1 kg');
await page.fill('#price1', '1200');
await page.fill('#about', 'Call me 98765 43210');
await page.waitForTimeout(3200);
await page.click('#send-more');
check('a phone number in the story is stopped', !!(await errorOf('about')), await errorOf('about'));
await page.fill('#about', 'I bake at home.');
await page.locator('[data-picker="photos"] input').setInputFiles(file('two.jpg', cake));
await page.waitForSelector('[data-q="photos"] .shots img');
await photo('15-more');
await page.click('#send-more');
await page.waitForFunction(() => /JazakAllahu/.test(document.querySelector('main').innerText) && !document.querySelector('#send-more')?.offsetParent);
const packet = sql(`SELECT * FROM additions WHERE business_id = ${s.id}`)[0];
check('it waits for MAS', JSON.parse(packet?.answers ?? '{}').about === 'I bake at home.' && JSON.parse(packet.photos).photos.length === 1, packet);
s = short();
check('and nothing changed by itself', s.about === '' && s.products === '[]' && JSON.parse(s.photos).length === 1, s);
const more = async (answers, code = s.more_code) => { const body = new FormData(); body.set('answers', JSON.stringify({ seconds: 60, code, ...answers })); return fetch(site + '/api/more', { method: 'POST', body, headers: { origin: site, 'cf-connecting-ip': `more-${Math.random()}` } }); };
check('a wrong link is stopped', (await more({ about: 'x' }, 'a'.repeat(24))).status === 404 && (await more({ about: 'x' }, "' OR 1=1")).status === 404);
await more({ orderTo: '+447700900999', whatsapp: '+447700900999', name: 'Stolen', city: 'Pune' });
check('the link can’t change name, city or number', !/900999|Stolen|Pune/.test(sql(`SELECT answers FROM additions WHERE business_id = ${s.id}`)[0].answers));
sql(`DELETE FROM additions WHERE business_id = ${s.id}`);

check('no errors on the pages', pageErrors.length === 0, pageErrors);
await browser.close();
print();
}

// ---------- 8. A bad person who skips the form ----------
async function likeARobot() {
const cake = readFileSync('test-data/photos/sample-cake.jpg');
const { title, check, print } = newReport();
title('Skipping the form');
let person = 0;
async function post(change = {}, files = {}, address = `10.0.0.${++person}`) {
  const answers = { founder: 'Test Robot', whatsapp: '9876543210', name: 'Robot', line: 'x', category: 'Other', city: 'Pune', region: 'MH', sellsIn: 'online', stage: 'Idea', about: 'x', orderBy: 'phone', orderTo: '9876543210', investors: 'no', promise1: 'yes', promise2: 'yes', promise3: 'yes', promise4: 'yes', sendId: crypto.randomUUID(), seconds: 90, ...change };
  const body = new FormData();
  body.set('answers', JSON.stringify(answers));
  for (const size of ['big', 'small']) if (!('photo1-big' in files)) body.set(`photo1-${size}`, new Blob([cake]), 'a.jpg'); // one photo is needed
  for (const [name, bytes] of Object.entries(files)) body.set(name, new Blob([bytes], { type: 'image/jpeg' }), 'a.jpg');
  const r = await fetch(site + '/api/list', { method: 'POST', body, headers: { origin: site, 'cf-connecting-ip': address } });
  return { status: r.status, ...(await r.json().catch(() => ({}))) };
}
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
const bare = new FormData();
bare.set('answers', JSON.stringify({ founder: 'Test Robot', name: 'Robot', line: 'x', category: 'Other', city: 'Pune', sellsIn: 'online', stage: 'Idea', orderBy: 'whatsapp', orderTo: '9876543210', promise1: 'yes', promise2: 'yes', promise3: 'yes', promise4: 'yes', sendId: crypto.randomUUID(), seconds: 90 }));
const noPhoto = await fetch(site + '/api/list', { method: 'POST', body: bare, headers: { origin: site, 'cf-connecting-ip': '10.0.1.1' } }).then((r) => r.json());
check('no photo at all', Object.keys(noPhoto.errors ?? {}).join() === 'photos', noPhoto);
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

const crash = (error) => { console.log(running.map((r) => r.join("\n")).join("\n")); bad++; console.error(error); };
await Promise.all([likeAFounder().catch(crash), likeARobot().catch(crash)]);
cleanUp();
stop();
console.log(bad ? `\n${bad} problem(s).` : '\nEverything passed.');
process.exit(bad ? 1 : 0);
