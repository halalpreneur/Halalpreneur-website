// Tests the notifications and the Friday Drop. Google and Apple can't be reached from here, so a small pretend carrier
// takes their place: it checks our signature and unlocks every message, exactly like a real phone does.
// Run it with: npm run test:news   (after npm run setup). Add a folder name to get screenshots: npm run test:news -- shots
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { allTicks, browserTool, loadLiveOnes, loadWaitingOnes, logIn, removeMadeUp, send, sendJson, sql, startSite } from './local-site.mjs';

let bad = 0;
const check = (name, ok, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
const title = (text) => console.log('\n' + text);
const folder = process.argv[2];
if (folder) mkdirSync(folder, { recursive: true });
const shot = (tab, name, full = true) => folder && tab.screenshot({ path: `${folder}/${name}.png`, fullPage: full });
const until = async (ready, seconds = 10) => { for (let i = 0; i < seconds * 10; i++) { if (await ready()) return true; await new Promise((done) => setTimeout(done, 100)); } return false; };

const settings = readFileSync('.dev.vars', 'utf8');
const ourKey = settings.match(/^PUSH_KEY=(.*)$/m)[1].split('.')[0];

// ---------- The pretend carrier ----------
const carrierPort = 4391;
const phones = new Map(); // address -> its keys
const arrived = []; // { address, message, ttl }
const wrong = [];
let mood = {}; // address -> the status it answers
let everybody = 0; // or one status for all
const carrier = createServer(async (request, answer) => {
  const parts = [];
  for await (const part of request) parts.push(part);
  const address = `http://localhost:${carrierPort}${request.url}`;
  const status = everybody || mood[address] || 201;
  if (status === 201) {
    try {
      arrived.push({ address, message: JSON.parse(unlock(Buffer.concat(parts), phones.get(address))), ttl: Number(request.headers.ttl) });
      checkSignature(request.headers.authorization);
    } catch (error) { wrong.push(error.message); }
  }
  answer.writeHead(status).end();
}).listen(carrierPort);

/** What a phone does with a message: RFC 8188 and RFC 8291, written again here only with the tools of Node. */
function unlock(body, phone) {
  const [salt, size, sender, box] = [body.subarray(0, 16), body[20], body.subarray(21, 21 + body[20]), body.subarray(21 + body[20])];
  if (size !== 65) throw new Error('the key of the sender is missing');
  const stretch = (from, by, info, many) => Buffer.from(hkdfSync('sha256', from, by, info, many));
  const base = stretch(phone.pair.computeSecret(sender), phone.auth, Buffer.concat([Buffer.from('WebPush: info\0'), phone.pair.getPublicKey(), sender]), 32);
  const lock = createDecipheriv('aes-128-gcm', stretch(base, salt, 'Content-Encoding: aes128gcm\0', 16), stretch(base, salt, 'Content-Encoding: nonce\0', 12));
  lock.setAuthTag(box.subarray(-16));
  const text = Buffer.concat([lock.update(box.subarray(0, -16)), lock.final()]);
  if (text.at(-1) !== 2) throw new Error('the end sign is missing');
  return text.subarray(0, -1).toString();
}
function checkSignature(header) {
  const [, token, key] = header.match(/^vapid t=(.+), k=(.+)$/);
  const point = Buffer.from(key, 'base64url');
  const [head, body, signature] = token.split('.');
  const open = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: point.subarray(1, 33).toString('base64url'), y: point.subarray(33).toString('base64url') } });
  if (key !== ourKey || !verify('sha256', Buffer.from(`${head}.${body}`), { key: open, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'))) throw new Error('wrong signature');
  const { aud, exp, sub } = JSON.parse(Buffer.from(body, 'base64url'));
  if (aud !== `http://localhost:${carrierPort}` || exp > Date.now() / 1000 + 86_400 || !/^https:/.test(sub)) throw new Error('wrong token');
}

const clear = () => { for (const table of ['phones', 'news']) sql(`DELETE FROM ${table}`); };
clear();
removeMadeUp();
let { site, stop } = await startSite(4348);
const cookie = await logIn(site);
await loadLiveOnes(site, cookie);

const inUtc = new Date().getUTCHours() * 60 + new Date().getUTCMinutes();
/** The clock of a phone on which it is this hour now. */
const aheadFor = (hour) => { let ahead = hour * 60 - inUtc; while (ahead < -720) ahead += 1440; while (ahead > 720) ahead -= 1440; return ahead; };
const day = aheadFor(13), night = aheadFor(2);
let made = 0;
function newPhone() {
  const pair = createECDH('prime256v1');
  pair.generateKeys();
  const phone = { address: `http://localhost:${carrierPort}/phone-${++made}`, pair, auth: randomBytes(16) };
  phones.set(phone.address, phone);
  return { address: phone.address, p256dh: pair.getPublicKey('base64url'), auth: phone.auth.toString('base64url') };
}
const joinWith = (it, wish = {}) => sendJson(site, '/api/push', { action: 'on', key: ourKey, city: '', likes: [], ahead: day, ...it, ...wish });
const join = async (wish) => { const it = newPhone(); const answer = await joinWith(it, wish); if (!answer.ok) throw new Error(await answer.text()); return it.address; };
const clock = () => fetch(`${site}/cdn-cgi/local/scheduled?cron=${encodeURIComponent('* * * * *')}`);
const write = (more = {}) => send(site, '/admin/news/do', { action: 'send', sure: 'yes', once: crypto.randomUUID(), title: 'New shops', words: 'Look at them.', city: '', category: '', opens: 'fits', ...more }, cookie);
const last = () => sql('SELECT * FROM news ORDER BY id DESC LIMIT 1')[0];
const go = async (id) => (await send(site, '/admin/news/do', { action: 'go', id }, cookie)).json();
const got = (address) => arrived.filter((a) => a.address === address).length;

// The small browser that other tests use can't show notifications. This one can, also without a screen
const browser = await browserTool().launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new'] });
const errors = [];
const android = 'Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36';
const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1';
async function openPhone({ agent = android, answer = 'granted', app = false, ...more } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', userAgent: agent, ...more });
  context.setDefaultTimeout(8000);
  if (answer === 'granted') await context.grantPermissions(['notifications'], { origin: site });
  // This browser has no carrier. So the page gets an address of ours, everything else is real
  const it = newPhone();
  await context.addInitScript(({ it, answer, app }) => {
    const read = (text) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)).buffer;
    const make = (key) => ({ endpoint: it.address, options: { applicationServerKey: read(key) }, toJSON: () => ({ endpoint: it.address, keys: { p256dh: it.p256dh, auth: it.auth } }), unsubscribe: async () => { localStorage.removeItem('pretend'); return true; } });
    PushManager.prototype.getSubscription = async () => (localStorage.getItem('pretend') ? make(localStorage.getItem('pretend')) : null);
    PushManager.prototype.subscribe = async ({ applicationServerKey }) => { localStorage.setItem('pretend', applicationServerKey); return make(applicationServerKey); };
    window.asked = 0;
    let now = localStorage.getItem('allowed') ?? 'default';
    Object.defineProperty(Notification, 'permission', { get: () => now });
    Notification.requestPermission = async () => { window.asked++; now = answer; localStorage.setItem('allowed', now); return now; };
    if (app) Object.defineProperty(navigator, 'standalone', { value: true });
  }, { it, answer, app });
  const tab = await context.newPage();
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
  return { context, tab, address: it.address };
}

try {
  title('Phones join');
  const robot = newPhone();
  for (const [name, more] of [
    ['a strange address', { address: 'https://bad.example/x' }], ['an address inside our network', { address: 'https://127.0.0.1/x' }], ['one that only looks right', { address: 'https://fcm.googleapis.com.bad.example/x' }],
    ['with a name in it', { address: 'https://me@fcm.googleapis.com/x' }], ['without https', { address: 'http://fcm.googleapis.com/x' }], ['broken keys', { p256dh: 'abc' }], ['no address', { address: undefined }],
  ]) check(`${name}: no`, (await joinWith({ ...robot, ...more })).status === 400);
  check('from another website: no', (await sendJson(site, '/api/push', { action: 'on', ...robot }, { origin: 'https://bad.example' })).status === 403);
  check('nothing was saved', sql('SELECT 1 FROM phones').length === 0);
  const old = await joinWith(robot, { key: 'B'.repeat(87) });
  check('joined with an old key of ours: it gets the new one', old.status === 409 && (await old.json()).key === ourKey);
  for (const address of ['https://fcm.googleapis.com/fcm/send/abc', 'https://web.push.apple.com/abc', 'https://updates.push.services.mozilla.com/wpush/v2/abc', 'https://wns2-pn1p.notify.windows.com/w/?token=abc'])
    check(`${new URL(address).hostname}: yes`, (await joinWith({ ...robot, address })).ok);
  clear();

  title('Who gets what');
  const indoreFood = await join({ city: 'indore', likes: ['Food and drinks', 'Nonsense'] });
  const indoreAll = await join({ city: 'Indore' });
  const everything = await join({});
  const puneFood = await join({ city: 'Pune', likes: ['Food and drinks'] });
  const indoreTravel = await join({ city: 'Indore', likes: ['Travel'] });
  const asleep = await join({ city: 'Indore', ahead: night });
  const saved = sql('SELECT * FROM phones ORDER BY id')[0];
  check('only city, wishes and the day are saved', saved.city === 'Indore' && saved.likes === '|Food and drinks|' && /^\d{4}-\d\d-\d\d$/.test(saved.joined_on) && Object.keys(saved).length === 13, saved);
  const count = await fetch(`${site}/admin/news/count?city=Indore&category=Food%20and%20drinks`, { headers: { cookie } }).then((r) => r.json());
  check('admin counts them before sending', JSON.stringify(count) === JSON.stringify({ all: 4, get: 4, night: 1 }), count);
  check('a stranger can’t count', (await fetch(`${site}/admin/news/count`)).status === 401);
  const once = crypto.randomUUID();
  await Promise.all([1, 2].map(() => write({ once, title: '2 new home bakers in Indore', city: 'Indore', category: 'Food and drinks' })));
  check('a double tap sends once', sql('SELECT 1 FROM news').length === 1);
  check('the clock runs', (await clock()).ok);
  await until(() => arrived.length >= 3, 5);
  check('city and wishes decide, and “All of India” gets it too', [indoreFood, indoreAll, everything].every((a) => got(a) === 1) && [puneFood, indoreTravel].every((a) => got(a) === 0), arrived);
  check('at night: nothing', got(asleep) === 0 && last().status === 'sending');
  check('the phone could unlock it, and our signature is right', !wrong.length && arrived[0].message.title === '2 new home bakers in Indore', wrong);
  check('a tap opens the shops that fit', arrived[0].message.url === `/explore?category=Food+and+drinks&city=Indore&news=${last().id}`, arrived[0].message.url);
  check('a phone that is off gets nothing after 9 in the evening', arrived.every((a) => a.ttl > 7 * 3600 && a.ttl <= 8 * 3600), arrived.map((a) => a.ttl));
  await clock();
  check('nobody gets it twice', arrived.length === 3);
  sql('UPDATE phones SET ahead = ? WHERE address = ?', day, asleep);
  sql("UPDATE news SET next_at = datetime('now', '-1 minute')");
  await clock();
  check('in the morning the last one gets it, and it is done', (await until(() => got(asleep) === 1, 3)) && arrived.length === 4 && last().status === 'done', last());

  title('At most 2 in a week');
  await write();
  await clock();
  await until(() => got(everything) === 2, 3);
  await write();
  await clock();
  await clock();
  check('the third one in a week does not come', got(everything) === 2 && got(indoreAll) === 2 && last().status === 'done', [got(everything), last()]);
  check('who had only one gets it', got(puneFood) === 2 && got(indoreTravel) === 2, got(puneFood));
  await joinWith({ address: everything, p256dh: phones.get(everything).pair.getPublicKey('base64url'), auth: phones.get(everything).auth.toString('base64url') }, { city: 'Delhi' });
  await write();
  await clock();
  check('saving again is no way around it', got(everything) === 2);
  sql("UPDATE phones SET sent_before = datetime('now', '-8 days') WHERE address = ?", everything);
  await write();
  await clock();
  check('after 7 days it comes again', await until(() => got(everything) === 3, 3));

  title('Small groups, and phones that do not answer');
  clear();
  arrived.length = 0;
  const many = [];
  for (let i = 0; i < 30; i++) many.push(await join({}));
  mood = { [many[3]]: 410, [many[7]]: 404, [many[20]]: 500 };
  await write();
  await clock();
  const first = arrived.length;
  check(`one group is small (${first} of 30)`, first > 0 && first <= 12, first);
  await Promise.all([go(last().id), clock(), go(last().id)]); // the page of MAS and the clock at the same moment
  await go(last().id);
  check('together they reach everybody, each one once', arrived.length === 27 && new Set(arrived.map((a) => a.address)).size === 27, arrived.length);
  check('phones that are gone are deleted', sql('SELECT COUNT(*) AS n FROM phones')[0].n === 28 && last().gone === 2 && last().sent === 27, last());
  const broken = () => sql('SELECT * FROM phones WHERE address = ?', many[20])[0];
  check('no answer: it stays, and it does not count for its 2 in a week', broken()?.bad === 1 && broken().last_sent === '' && last().status === 'sending', broken());
  const again = async () => { sql("UPDATE news SET next_at = datetime('now', '-1 minute')"); await clock(); };
  mood = {};
  await again();
  check('10 minutes later it gets it', got(many[20]) === 1 && broken().bad === 0 && last().status === 'done', [broken(), last()]);
  mood = { [many[20]]: 500 };
  sql("UPDATE phones SET last_sent = '', sent_before = ''");
  for (let m = 0; m < 3; m++) { sql("UPDATE phones SET last_sent = '', sent_before = ''"); await write(); for (let i = 0; i < 6 && last().status === 'sending'; i++) await again(); }
  check('3 messages without any answer: deleted', !broken(), broken());
  check('and all the others are still there', sql('SELECT COUNT(*) AS n FROM phones')[0].n === 27);
  mood = {};
  everybody = 503;
  sql("UPDATE phones SET last_sent = '', sent_before = ''");
  await write();
  for (let i = 0; i < 12; i++) await again();
  check('Google itself is down: nobody is deleted', sql('SELECT COUNT(*) AS n, SUM(bad) AS bad FROM phones')[0].n === 27 && sql('SELECT SUM(bad) AS bad FROM phones')[0].bad === 0, sql('SELECT SUM(bad) AS bad FROM phones'));
  everybody = 0;
  const before = arrived.length;
  await send(site, '/admin/news/do', { action: 'stop', id: last().id }, cookie);
  await again();
  check('MAS stops it: nobody else gets it', last().status === 'stopped' && arrived.length === before);
  sql("INSERT INTO phones (address, p256dh, auth, our_key, ahead) VALUES (?, 'nonsense', 'x', ?, ?)", `http://localhost:${carrierPort}/robot`, ourKey.slice(0, 16), day);
  await write();
  for (let i = 0; i < 4; i++) await again();
  check('a phone with nonsense keys is deleted', !sql("SELECT 1 FROM phones WHERE p256dh = 'nonsense'").length);
  for (const [name, more] of [['empty', { title: '' }], ['long', { title: 'x'.repeat(41) }], ['page', { opens: 'https://bad.example' }], ['page', { opens: '/admin' }], ['sure', { sure: '' }]]) {
    const n = sql('SELECT COUNT(*) AS n FROM news')[0].n;
    check(`a message with a problem (${name}) is not sent`, (await write(more)).headers.get('location').endsWith(`done=${name}`) && sql('SELECT COUNT(*) AS n FROM news')[0].n === n);
  }

  title('A visitor on Android');
  clear();
  const a = await openPhone();
  await a.tab.goto(`${site}/news`);
  const card = a.tab.locator('[data-notice-title]');
  check('the benefit comes first, and the phone does not ask', (await card.innerText()) === '2 new food businesses in Indore' && (await a.tab.evaluate(() => window.asked)) === 0);
  await shot(a.tab, 'news-ask');
  await a.tab.fill('#news-city', 'luckn');
  await shot(a.tab, 'news-cities', false);
  await a.tab.locator('.cities li').first().tap();
  await a.tab.tap('[data-like="Travel"]');
  check('the example speaks about their own wish', (await card.innerText()) === '2 new travel businesses in Lucknow', await card.innerText());
  await a.tab.tap('[data-turn-on]');
  await a.tab.locator('[data-news=on]').waitFor();
  const [mine] = sql('SELECT * FROM phones');
  check('only a tap asks the phone, and it is saved', (await a.tab.evaluate(() => window.asked)) === 1 && mine.city === 'Lucknow' && mine.likes === '|Travel|' && mine.address === a.address, mine);
  await shot(a.tab, 'news-on');
  check('the phone shows a first one by itself', await until(() => a.tab.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).some((n) => n.title === 'It works'))));
  const joined = sql("SELECT visit, created_at FROM events WHERE kind = 'news' AND detail = 'on'");
  check('counted without a visit number, only the day', joined.length === 1 && joined[0].visit === '' && joined[0].created_at.endsWith('00:00:00'), joined);
  await a.tab.goto(`${site}/me`);
  check('/me says that it is on', (await a.tab.locator('#news-state').innerText()).includes('On for Lucknow'));
  await a.tab.goto(`${site}/news`);
  await a.tab.tap('[data-change]');
  await a.tab.tap('[data-like="Travel"]');
  await a.tab.tap('[data-turn-on]');
  await a.tab.locator('[data-news=on]').waitFor();
  check('changing a wish changes the same phone', (await until(() => sql('SELECT likes FROM phones')[0].likes === '')) && sql('SELECT 1 FROM phones').length === 1 && sql("SELECT 1 FROM events WHERE detail = 'on'").length === 1);

  // The real helper on the phone gets a real push
  const tools = await a.context.newCDPSession(a.tab);
  const found = new Promise((done) => tools.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => registrations[0] && done(registrations[0].registrationId)));
  await tools.send('ServiceWorker.enable');
  const deliver = async (data) => tools.send('ServiceWorker.deliverPushMessage', { origin: site, registrationId: await found, data });
  await a.tab.evaluate(() => navigator.serviceWorker.ready);
  await new Promise((done) => setTimeout(done, 500)); // the browser needs a moment before it takes the first one
  await deliver(JSON.stringify({ id: 7, title: 'Friday Drop', body: '5 new shops', url: '/friday?news=7' }));
  const notices = () => a.tab.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => ({ title: n.title, body: n.body, url: n.data?.url, buttons: n.actions?.map((x) => x.title).join() })));
  check('a push shows the notification, with “Stop these”', await until(async () => (await notices()).some((n) => n.title === 'Friday Drop' && n.body === '5 new shops' && n.url === '/friday?news=7' && n.buttons === 'Look,Stop these')), await notices());
  await deliver('broken');
  check('a broken one still shows something', await until(async () => (await notices()).some((n) => n.title === 'Halalpreneur')));

  const tapped = await a.context.serviceWorkers()[0].evaluate(async (address) => {
    registration.pushManager.getSubscription = async () => ({ endpoint: address, unsubscribe: async () => true }); // the helper has no carrier either
    const [notification] = await registration.getNotifications();
    dispatchEvent(new NotificationEvent('notificationclick', { notification, action: 'stop' }));
    return notification.title;
  }, a.address);
  check('“Stop these” on the notification: deleted, without opening the website', (await until(() => sql('SELECT 1 FROM phones').length === 0)) && tapped);
  await a.tab.evaluate(() => localStorage.removeItem('pretend')); // what the phone itself does then
  await a.tab.goto(`${site}/news`);
  check('and the page knows it', await until(() => a.tab.locator('[data-turn-on]').isVisible()), await a.tab.locator('.news-box').innerText());
  await a.tab.tap('[data-turn-on]');
  await a.tab.locator('[data-news=on]').waitFor();

  await a.tab.goto(`${site}/friday?news=7`);
  check('opened from a notification: counted, clean address, one tap to stop', (await until(() => sql("SELECT 1 FROM events WHERE detail = 'opened-7'").length === 1)) && new URL(a.tab.url()).search === '' && (await a.tab.locator('#news-line button').isVisible()));
  await shot(a.tab, 'news-line', false);
  await a.tab.tap('#news-line button');
  check('stopped with one tap: deleted here and on the phone', (await until(() => sql('SELECT 1 FROM phones').length === 0)) && (await a.tab.evaluate(() => localStorage.getItem('news') === null && localStorage.getItem('pretend') === null)));
  await a.tab.goto(`${site}/news`);
  await a.tab.tap('[data-turn-on]');
  await a.tab.locator('[data-turn-off]').tap();
  check('the same on /news', (await until(() => sql('SELECT 1 FROM phones').length === 0)) && (await until(async () => (await a.tab.locator('.news-box .problem').innerText()).startsWith('Stopped'))));

  const no = await openPhone({ answer: 'denied' });
  await no.tab.goto(`${site}/news`);
  await no.tab.tap('[data-turn-on]');
  await no.tab.locator('[data-news=blocked]').waitFor();
  check('said no: how to allow it, and another way to hear from us', (await no.tab.locator('[data-news=blocked] .elsewhere a').isVisible()) && sql('SELECT 1 FROM phones').length === 0);
  await shot(no.tab, 'news-blocked');

  title('iPhone, Instagram and laptop');
  const apple = await openPhone({ agent: iphone });
  await apple.tab.goto(`${site}/news`);
  check('iPhone in the browser: add the app first, or the other way', (await apple.tab.locator('[data-news=iphone]').isVisible()) && (await apple.tab.locator('[data-news=iphone] .elsewhere a').isVisible()) && !(await apple.tab.locator('[data-turn-on]').isVisible()));
  await shot(apple.tab, 'news-iphone');
  const app = await openPhone({ agent: iphone, app: true });
  await app.tab.goto(`${site}/news`);
  await app.tab.tap('[data-turn-on]');
  await app.tab.locator('[data-news=on]').waitFor();
  check('iPhone, inside the app: it works', sql('SELECT 1 FROM phones').length === 1);
  const insta = await openPhone({ agent: android.replace('K)', 'K; wv)') + ' Instagram 410.0.0.0 Android' });
  await insta.tab.goto(`${site}/news`);
  check('Instagram: open the real browser, at this page', (await insta.tab.locator('[data-news=inside] [data-way]').getAttribute('href')).includes('/news'));
  await shot(insta.tab, 'news-instagram');
  const laptop = await openPhone({ agent: undefined, viewport: { width: 1280, height: 860 }, isMobile: false, hasTouch: false });
  await laptop.tab.goto(`${site}/news`);
  check('laptop: the form', await laptop.tab.locator('[data-turn-on]').isVisible());
  await shot(laptop.tab, 'news-laptop');

  title('Friday Drop');
  clear();
  arrived.length = 0;
  const refs = await loadWaitingOnes(site, cookie);
  const row = (ref) => sql('SELECT * FROM businesses WHERE ref = ?', ref)[0];
  const waiting = refs.filter((ref) => row(ref).status === 'new').slice(0, 3);
  const liveBefore = sql('SELECT COUNT(*) AS n FROM live_businesses')[0].n;
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  m.setDefaultTimeout(8000);
  const [name, value] = cookie.split('=');
  await m.addCookies([{ name, value, domain: 'localhost', path: '/', secure: true }]);
  const mas = await m.newPage();
  mas.on('pageerror', (e) => errors.push(e.message));
  mas.on('console', (it) => it.type() === 'error' && errors.push(it.text()));
  await mas.goto(`${site}/admin/${waiting[0]}`);
  for (const box of await mas.locator('.ticks input').all()) await box.check();
  await mas.tap('text="Approve for Friday"');
  await mas.waitForURL('**done=friday*');
  await shot(mas, 'admin-friday-shop');
  check('“Approve for Friday”: checked, but not on the website', row(waiting[0]).friday === 1 && row(waiting[0]).status === 'new' && sql('SELECT COUNT(*) AS n FROM live_businesses')[0].n === liveBefore && (await fetch(`${site}/b/${row(waiting[0]).slug}`)).status === 404);
  check('the message to the founder says Friday', (await mas.locator('#message').inputValue()).includes('opens this Friday'));
  for (const ref of waiting.slice(1)) await send(site, '/admin/do', { ref, ...allTicks, action: 'approve', when: 'friday' }, cookie);
  check('without all ticks: no', (await send(site, '/admin/do', { ref: waiting[1], action: 'approve', when: 'friday', 'ok-photos': 'yes' }, cookie)).headers.get('location').includes('done=ticks'));
  sql("UPDATE businesses SET ticked = '[\"photos\"]' WHERE ref = ?", waiting[2]); // MAS changed a price after his check
  const reader = await join({ city: 'Pune' });
  await mas.goto(`${site}/admin/friday`);
  check('admin shows who waits, and who must be checked again', (await mas.locator('.inbox li').count()) === 3 && (await mas.locator('.when:has-text("Check it again")').count()) === 1);
  check('and how many phones get it', await until(async () => (await mas.locator('#news-count').innerText()).startsWith('1 phone gets it')), await mas.locator('#news-count').innerText());
  await shot(mas, 'admin-friday');
  await mas.fill('#news-title', 'Friday Drop: look');
  check('the preview follows the words', (await mas.locator('[data-notice-title]').innerText()) === 'Friday Drop: look');
  await mas.check('[name=sure]');
  await mas.tap('text=/^Open 2 shops and send/');
  await mas.waitForURL('**/admin/friday?done=sent');
  await shot(mas, 'admin-friday-done');
  check('both are open, the third one waits', waiting.slice(0, 2).every((ref) => row(ref).status === 'approved' && row(ref).friday === 0 && row(ref).live_since) && row(waiting[2]).friday === 1 && sql('SELECT COUNT(*) AS n FROM live_businesses')[0].n === liveBefore + 2);
  const live = sql(`SELECT l.* FROM live_businesses l JOIN businesses b ON b.id = l.business_id WHERE b.ref = ?`, waiting[0])[0];
  check('the public copy is complete', live.price_from > 0 && live.place_no > 0 && JSON.parse(live.ticked).length === 6, live);
  await clock();
  check('one notification goes out', (await until(() => arrived.length === 1, 3)) && got(reader) === 1 && arrived[0].message.url === `/friday?news=${last().id}`, arrived);
  const drop = await fetch(`${site}/friday`).then((r) => r.text());
  check('/friday shows exactly these shops', (drop.match(/data-find=/g) ?? []).length === 2 && drop.includes('2 new shops'));
  await a.tab.goto(`${site}/friday`);
  await shot(a.tab, 'friday');
  await send(site, '/admin/do', { ref: waiting[2], action: 'not-friday' }, cookie);
  check('“Take it out of Friday”: with the new ones again', row(waiting[2]).friday === 0 && row(waiting[2]).status === 'new');
  check('nothing ready: nothing opens and nothing is sent', (await send(site, '/admin/news/do', { action: 'open-send', sure: 'yes', title: 'x', words: 'y', opens: '/friday' }, cookie)).headers.get('location').endsWith('done=none') && sql('SELECT 1 FROM news').length === 1);

  title('News in admin');
  await mas.goto(`${site}/admin/news`);
  await shot(mas, 'admin-news');
  for (let i = 0; i < 25; i++) await join({ city: 'Agra' });
  await mas.fill('#news-title', 'New in Agra');
  await mas.fill('#news-words', 'A new bakery opened today.');
  await mas.fill('#news-city', 'Agra');
  check('the number follows the city', await until(async () => (await mas.locator('#news-count').innerText()).startsWith('25 phones get it')), await mas.locator('#news-count').innerText());
  await mas.tap('#news-try');
  check('trying needs notifications on this phone', (await mas.locator('#news-tried').innerText().then(() => until(async () => (await mas.locator('#news-tried').innerText()).includes('not on here')))));
  const tried = await (await send(site, '/admin/news/do', { action: 'try', title: 'Try', words: 'Only me', opens: '/', address: reader }, cookie)).json();
  check('a try goes only to his phone, and counts for nobody', tried.result === 'sent' && got(reader) === 2 && sql('SELECT 1 FROM news').length === 1);
  await mas.check('[name=sure]');
  await mas.tap('text="Send it"');
  await mas.waitForURL('**done=sent');
  check('while MAS looks, it goes out without waiting for the clock', await until(async () => (await mas.locator('[data-progress]').first().innerText().catch(() => '')) === 'All sent.') && last().sent === 25, last());
  await shot(mas, 'admin-news-sent');

  title('Without the key');
  check('the admin key box is not there while we have a key', !(await mas.locator('#new-key').count()));
  stop();
  writeFileSync('.dev.vars', settings.replace(/^PUSH_KEY=.*$/m, 'PUSH_KEY='));
  ({ site, stop } = await startSite(4348));
  const quiet = await openPhone();
  await quiet.tab.goto(`${site}/news`);
  check('/news: “come soon” and the other way', (await quiet.tab.locator('[data-news=none]').innerText()).includes('come soon') && (await quiet.tab.locator('[data-news=none] .elsewhere a').isVisible()) && !(await quiet.tab.locator('[data-turn-on]').isVisible()));
  await shot(quiet.tab, 'news-no-key');
  for (const page of ['/', '/explore', '/me', '/friday']) check(`${page} works`, (await quiet.tab.goto(site + page)).status() === 200);
  check('a phone can’t join, but it can leave', (await joinWith(newPhone())).status === 503 && (await sendJson(site, '/api/push', { action: 'off', address: 'x' })).ok);
  check('the clock runs, and sends nothing', (await clock()).ok);
  await m.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: site });
  await mas.goto(`${site}/admin/news`);
  await shot(mas, 'admin-news-key');
  await mas.tap('#new-key');
  await until(async () => (await mas.locator('#new-key').innerText()) === 'Copied');
  const fresh = await mas.evaluate(() => navigator.clipboard.readText());
  check('admin makes a key, and never shows it', /^B[\w-]{86}\.[\w-]{43}$/.test(fresh) && !(await mas.content()).includes(fresh.split('.')[1]));
  // And the website really works with a key that was made like this
  stop();
  writeFileSync('.dev.vars', settings.replace(/^PUSH_KEY=.*$/m, `PUSH_KEY=${fresh}`));
  ({ site, stop } = await startSite(4348));
  check('this key works', (await (await fetch(`${site}/api/push`)).json()).key === fresh.split('.')[0]);
  await sendJson(site, '/api/push', { action: 'on', key: fresh.split('.')[0], ...newPhone(), ahead: day });
  await write({ city: '' });
  await clock();
  check('and phones of the old key are left alone', last().sent === 1 && sql('SELECT COUNT(*) AS n FROM phones')[0].n > 1, last());

  const words = [...phones.keys()].map((address) => address.split('/').pop()).slice(0, 3);
  const pages = await Promise.all(['/', '/news', '/friday', '/me', '/api/push'].map((page) => fetch(site + page).then((r) => r.text())));
  check('no page shows a phone or the secret key', !pages.some((text) => words.some((w) => text.includes(w)) || text.includes(fresh.split('.')[1])));
  check('no errors in the browser', !errors.length, errors);
} catch (error) {
  for (const context of browser.contexts()) for (const tab of context.pages()) console.log('It was here:', tab.url(), await tab.locator('h1').allInnerTexts().catch(() => ''));
  check('the test stopped here', false, error.stack);
}
writeFileSync('.dev.vars', settings);
await browser.close();
clear();
removeMadeUp();
stop();
carrier.close();
console.log(bad ? `\n${bad} problem(s)` : '\nAll good.');
process.exit(bad ? 1 : 0);
