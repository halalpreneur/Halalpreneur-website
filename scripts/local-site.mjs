// Helpers for tests and the preview: starts the website in this session, and fills it with made-up businesses.
// Everything here works only with the test website and the test database inside this session.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, openSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { rolldown } from 'rolldown'; // comes with Astro
import { bazaarShops, founderAddedMore, introRequests, liveBusinesses, shopTips, ratings, reports, visitors, waitingFounders, waitingRatings } from '../test-data/made-up.mjs';

export const adminKey = () => readFileSync('.dev.vars', 'utf8').match(/^ADMIN_KEY=(.*)$/m)[1].trim();

export async function startSite(port) {
  const site = `http://localhost:${port}`;
  // An old website on this port would give wrong test results
  if (await fetch(site).then(() => true, () => false)) throw new Error(`Something is already running on port ${port}. Stop it first.`);
  let server;
  const log = join(tmpdir(), `website-${process.pid}-${port}.log`); // a file and not a pipe: with a pipe the website can hang
  const start = () => (server = spawn('npx', ['astro', 'preview', '--port', String(port), '--ignore-lock'], { stdio: ['ignore', 'ignore', openSync(log, 'w')], detached: true }));
  const stop = () => { try { process.kill(-server.pid, 'SIGKILL'); } catch { /* already gone */ } };
  process.on('exit', stop);
  start();
  for (let i = 0; i < 200; i++) {
    if (await fetch(site + '/api/list').then((r) => r.ok, () => false)) return { site, stop };
    // Two websites that start at the same moment can want the same debug port. Then one stops or hangs, and we start it again.
    if (server.exitCode !== null || readFileSync(log, 'utf8').includes('EADDRINUSE')) {
      stop();
      await new Promise((done) => setTimeout(done, Math.random() * 2000));
      start();
    }
    await new Promise((done) => setTimeout(done, 200));
  }
  throw new Error('The website did not start. Run "npm run setup" first.');
}

// The local database is a file. We open it directly to see what was really saved.
export function sql(text, ...values) {
  const folder = '.cloudflare/state/v3/d1/miniflare-D1DatabaseObject';
  const db = new DatabaseSync(`${folder}/${readdirSync(folder).find((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite')}`);
  try {
    db.exec('PRAGMA busy_timeout = 3000'); // the website may be writing at this moment
    return db.prepare(text).all(...values);
  } finally {
    db.close();
  }
}

/** Sends something to admin like a browser does. Does not follow to the next page by itself. */
export const send = (site, path, fields, cookie = '', more = {}) =>
  fetch(site + path, { method: 'POST', redirect: 'manual', body: new URLSearchParams(fields), headers: { origin: site, cookie, 'cf-connecting-ip': '192.0.2.1', ...more } });

export async function logIn(site) {
  const answer = await send(site, '/admin/login', { key: adminKey() }, '', { 'cf-connecting-ip': `login-${Math.random()}` });
  return (answer.headers.get('set-cookie') ?? '').split(';')[0];
}

/** A made-up customer asks, MAS approves with these shops, and the first of them answers. */
export async function loadAsk(site, cookie, shops, answer = { price: '₹180 each', message: 'Dates and two sweets in a printed box. Ready 4 days after you order.' }) {
  const sent = await sendJson(site, '/api/ask', {
    what: '50 nikah boxes with dates and sweets', city: 'Hyderabad', need_by: new Date(Date.now() + 20 * 86_400_000).toLocaleDateString('en-CA'), budget: 'under ₹200 each',
    name: 'Made Up Customer', phone: '+447700900555', agree: 'yes', sendId: crypto.randomUUID(), seconds: 30,
  }).then((r) => r.json());
  if (!sent.go) throw new Error(`The made-up request: ${JSON.stringify(sent)}`);
  const code = sent.go.split('/')[2];
  const [{ ref }] = sql('SELECT ref FROM asks WHERE code = ?', code);
  const ids = shops.map((slug) => sql('SELECT business_id AS id FROM live_businesses WHERE slug = ?', slug)[0].id);
  await send(site, '/admin/asks/do', [['ref', ref], ['action', 'open'], ['what', '50 nikah boxes with dates and sweets'], ['city', 'Hyderabad'], ['category', 'Food and drinks'], ...ids.map((id) => ['shop', String(id)])], cookie);
  if (answer) await answerAsk(site, shops[0], ref, answer);
  return { code, ref };
}
export const answerAsk = (site, slug, ask, answer) =>
  sendJson(site, '/api/answer', { code: sql('SELECT more_code FROM businesses JOIN live_businesses l ON l.business_id = businesses.id WHERE l.slug = ?', slug)[0].more_code, ask, ...answer });

/** For a Google page there must be 3 shops in one city. This moves two made-up shops to Hyderabad for a moment. */
export function threeForNikah() {
  const old = sql("SELECT slug, city, search_words FROM live_businesses WHERE slug IN ('tohfa-box', 'noor-threads')");
  sql("UPDATE live_businesses SET city = 'Hyderabad' WHERE slug IN ('tohfa-box', 'noor-threads')");
  sql("UPDATE live_businesses SET search_words = 'nikah kurta, wedding stole' WHERE slug = 'noor-threads'");
  return () => { for (const s of old) sql('UPDATE live_businesses SET city = ?, search_words = ? WHERE slug = ?', s.city, s.search_words, s.slug); };
}

/** A day from today in India, like 2027-02-01. */
export const dayFrom = (plus) => new Date(Date.now() + plus * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

/** Switches on a made-up bazaar ( open today by default ) and lets the made-up shops join. Call it after the shops are sent. */
export function loadBazaar({ kind = 'ramadan', opens = 0, starts = 8, big = 38 } = {}) {
  sql('DELETE FROM bazaar_shops');
  sql('DELETE FROM bazaars');
  sql('INSERT INTO bazaars (kind, is_on, opens, starts, big_day) VALUES (?, 1, ?, ?, ?)', kind, dayFrom(opens), dayFrom(starts), dayFrom(big));
  const [{ id }] = sql('SELECT id FROM bazaars');
  for (const s of bazaarShops) {
    const [shop] = sql('SELECT id FROM businesses WHERE name = ?', liveNameOf(s.slug));
    if (!shop) continue;
    sql('INSERT INTO bazaar_shops (bazaar_id, business_id, aisle, last_day, offer, member_offer, new_offer, new_member_offer, waiting) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      id, shop.id, s.aisle, dayFrom(big - s.last), s.offer, s.member, s.waits ?? s.offer, s.member, s.waits ? 1 : 0);
  }
  return id;
}
// "crumbs-by-sana" -> "Crumbs by Sana". A shop has no address before its first Approve, so we look by name
const liveNameOf = (slug) => liveBusinesses.find((b) => b.name.toLowerCase().replaceAll(' ', '-') === slug)?.name ?? '';

/** Two made-up reel links with some visits. */
export function loadReels() {
  for (const [code, name, target, visits, orders] of [['cake1', 'Sana’s cakes, the reel of 20 December', '/b/crumbs-by-sana', 64, 9], ['nikah', 'Ask the ummah: nikah boxes', '/ask', 31, 0]]) {
    sql('INSERT INTO reels (code, name, target) VALUES (?, ?, ?)', code, name, target);
    for (const [kind, many] of [['page', visits], ['order', orders]])
      sql("WITH RECURSIVE n (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?) INSERT INTO events (kind, visit, reel) SELECT ?, ? || '-' || i, ? FROM n WHERE ? > 0", many || 1, kind, code, code, many);
  }
}

/** Sends something to our /api like the script on a page does. */
export const sendJson = (site, path, data, more = {}) =>
  fetch(site + path, { method: 'POST', body: JSON.stringify(data), headers: { 'content-type': 'application/json', origin: site, 'cf-connecting-ip': `test-${Math.random()}`, ...more } });

/** Reads one of our own code files. "cloudflare:workers" exists only on Cloudflare, so we pretend it. */
export async function load(path) {
  const pretend = {
    name: 'pretend-cloudflare',
    resolveId: (id) => (id === 'cloudflare:workers' ? id : null),
    load: (id) => (id === 'cloudflare:workers' ? 'export const env = globalThis.testSettings; export const waitUntil = (work) => work;' : null),
  };
  const bundle = await rolldown({ input: path, plugins: [pretend] });
  const { output } = await bundle.generate({ format: 'esm' });
  return import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'));
}
/** The browser that is already installed in this session. */
export const browserTool = () => createRequire(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim() + '/')('playwright').chromium;

// ---------- The made-up businesses ( test-data/made-up.mjs ) ----------

// Every made-up business has a send number that starts with this. So we never touch another business.
const mark = '00000000-0000-4000-8000-';
export const isMadeUp = `send_id LIKE '${mark}%'`;
export const allTicks = Object.fromEntries(['photos', 'links', 'prices', 'number', 'halal', 'money'].map((key) => [`ok-${key}`, 'yes']));
// The small copies ( 480 px ) are as heavy as the ones the founder form makes, so a speed test is honest
export const photoFile = (name, size) => [...(size === 'small' ? ['test-data/photos/small/'] : []), 'test-data/photos/', 'public/photos/'].map((folder) => folder + name).find((path) => existsSync(path));

export function removeMadeUp() {
  for (const { id } of sql(`SELECT id FROM businesses WHERE ${isMadeUp}`)) {
    for (const table of ['live_businesses', 'admin_notes', 'supports', 'reports', 'intro_requests', 'word_links', 'ratings', 'rate_links', 'additions', 'ask_matches', 'ask_answers', 'bazaar_shops']) sql(`DELETE FROM ${table} WHERE business_id = ?`, id);
    sql('DELETE FROM businesses WHERE id = ?', id);
  }
  sql("DELETE FROM intro_requests WHERE email LIKE '%@example.com'"); // example.com belongs to nobody, so these are made up too
  sql("DELETE FROM contacts WHERE email LIKE '%@example.com' OR whatsapp LIKE '+447700900%'");
  if (!sql('SELECT 1 FROM contacts LIMIT 1').length) sql("DELETE FROM sqlite_sequence WHERE name = 'contacts'"); // the next member is no. 1 again
  for (const table of ['tip_tickets', 'shop_tips', 'events', 'interests', 'needs', 'word_links', 'phones', 'news', 'ask_answers', 'ask_matches', 'asks', 'reels', 'bazaar_shops', 'bazaars']) sql(`DELETE FROM ${table}`); // this test database has no real visitors
}

/** Sends one made-up business through the real founder form, with its photos. Gives back its number. */
async function sendOne(site, { photos, face, productPhotos = {}, day, supports, featured, days, then, ...answers }, i) {
  const form = new FormData();
  form.set('answers', JSON.stringify({ ...answers, sendId: mark + String(i).padStart(12, '0') }));
  const add = (field, name) => {
    for (const size of ['big', 'small']) form.set(`${field}-${size}`, new Blob([readFileSync(photoFile(name, size))]), name);
  };
  // The form needs one photo now. But older businesses have none, so we take it out again below
  (photos.length ? photos : ['sample-soap.jpg']).forEach((name, n) => add(`photo${n + 1}`, name));
  if (face) add('founderPhoto', face);
  for (const [n, name] of Object.entries(productPhotos)) add(`productPhoto${n}`, name);
  const answer = await fetch(site + '/api/list', { method: 'POST', body: form, headers: { origin: site, 'cf-connecting-ip': `made-up-${Math.random()}` } }).then((r) => r.json());
  if (!answer.ref) throw new Error(`${answers.name}: ${JSON.stringify(answer)}`);
  if (!photos.length) sql("UPDATE businesses SET photos = '[]' WHERE ref = ?", answer.ref);
  return answer.ref;
}
export const approve = (site, cookie, ref) => send(site, '/admin/do', { ref, ...allTicks, action: 'approve' }, cookie);

/** The 11 businesses of the test website, sent but not approved yet. */
export async function sendLiveOnes(site) {
  const refs = [];
  for (const [i, b] of liveBusinesses.entries()) {
    const ref = await sendOne(site, b, i + 1);
    const { id } = sql('SELECT id FROM businesses WHERE ref = ?', ref)[0];
    sql("WITH RECURSIVE n (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?) INSERT INTO supports (business_id, browser_id) SELECT ?, 'made-up-' || i FROM n", b.supports, id);
    addRatings(id, b.name);
    refs.push(ref);
  }
  return refs;
}
// Directly into the test database, because real ratings need 12 hours. Approve copies them to the public table.
function addRatings(id, name) {
  const { stars = [], words = [] } = ratings[name] ?? {};
  const left = [...words]; // the newest ones have words
  const all = stars.flatMap((many, i) => Array.from({ length: many }, () => 5 - i));
  for (const [star] of words) all.splice(all.indexOf(star), 1);
  [...left, ...all.map((star) => [star, ''])].forEach(([star, text], i) =>
    sql("INSERT INTO ratings (business_id, ticket, came_by, stars, words, status, started_at, rated_at) VALUES (?, ?, 'order', ?, ?, 'shown', datetime('now', ?), datetime('now', ?))", id, `made-up-${i}`, star, text, `-${i * 2 + 6} days`, `-${i * 2 + 2} days`));
}
/** Taps Approve in admin, like MAS. Then it puts the day of the check back, so the order is always the same. */
export async function approveLiveOne(site, cookie, ref, i) {
  const { day, featured } = liveBusinesses[i];
  await approve(site, cookie, ref);
  if (featured) await send(site, '/admin/do', { ref, action: 'feature' }, cookie);
  sql('UPDATE businesses SET checked_on = ?, live_since = ? WHERE ref = ?', day, day, ref);
  sql('UPDATE live_businesses SET checked_on = ?, live_since = ? WHERE business_id = (SELECT id FROM businesses WHERE ref = ?)', day, day, ref);
}
export async function loadLiveOnes(site, cookie) {
  const refs = await sendLiveOnes(site);
  for (const [i, ref] of refs.entries()) await approveLiveOne(site, cookie, ref, i);
  return refs;
}

/** The 6 founders for the admin page. */
export async function loadWaitingOnes(site, cookie) {
  const refs = [];
  for (const [i, b] of waitingFounders.entries()) {
    const ref = await sendOne(site, b, i + 101);
    refs.push(ref);
    sql("UPDATE businesses SET created_at = datetime('now', ?) WHERE ref = ?", `-${b.days} days`, ref);
    if (b.then === 'approve') await approve(site, cookie, ref);
    if (b.then === 'fix') await send(site, '/admin/do', { ref, action: 'fix', 'fix-prices': 'yes' }, cookie);
  }
  await send(site, '/admin/do', { ref: refs[0], action: 'note', note: 'I ordered one box to test. It came on time.' }, cookie);
  return refs;
}

/** Shops that made-up people told us about. The last one is already on the website, through its Instagram page. */
export async function loadTips(site) {
  for (const { shop, city, instagram, people = 1, status = 'new', of = '' } of shopTips) {
    for (let i = 0; i < people; i++) await sendJson(site, '/api/suggest', { shop, city, instagram, ticket: crypto.randomUUID(), seconds: 20 });
    sql('UPDATE shop_tips SET status = ?, business_id = (SELECT id FROM businesses WHERE name = ?) WHERE instagram = ?', status, of, instagram);
  }
}

/** One founder used the link "Add more". It waits in admin. */
export async function loadMore(site, ref) {
  const [{ more_code: code }] = sql('SELECT more_code FROM businesses WHERE ref = ?', ref);
  const form = new FormData();
  form.set('answers', JSON.stringify({ ...founderAddedMore.answers, code, seconds: 60 }));
  for (const size of ['big', 'small']) form.set(`photo1-${size}`, new Blob([readFileSync(photoFile(founderAddedMore.photo, size))]), 'photo.jpg');
  const answer = await fetch(site + '/api/more', { method: 'POST', body: form, headers: { origin: site, 'cf-connecting-ip': `made-up-${Math.random()}` } }).then((r) => r.json());
  if (!answer.ok) throw new Error(`Add more: ${JSON.stringify(answer)}`);
}

/** A report and an investor request, sent through the real forms. */
export async function loadMessages(site) {
  for (const report of reports) await sendJson(site, '/api/report', { ...report, seconds: 60 });
  const [rahman] = sql("SELECT business_id AS id FROM live_businesses WHERE slug = 'rahman-woodcraft'");
  if (rahman) waitingRatings.forEach(({ stars, words, order }, i) =>
    sql("INSERT INTO ratings (business_id, ticket, came_by, stars, words, started_at, rated_at) VALUES (?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))",
      rahman.id, `made-up-${i}`, order ? 'order' : 'link', stars, words, `-${(order ?? 0) + 2} hours`, '-2 hours'));
  for (const request of introRequests) await sendJson(site, '/api/intro', { ...request, agree: 'yes', seconds: 60 });
}

/** 148 made-up phones with notifications on, and one message that went out. Nobody lives at these addresses. */
export function loadPhones(key) {
  sql("WITH RECURSIVE n (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?) INSERT INTO phones (address, p256dh, auth, our_key, ahead) SELECT 'http://localhost:1/made-up-' || i, 'x', 'x', ?, 330 FROM n", visitors.news.on, key);
  sql("INSERT INTO news (once, title, words, city, category, opens, status, created_at, last_phone, sent) VALUES ('made-up', '2 new home bakers in Indore', 'Cakes and biscuits from a home kitchen. Look at their photos and prices.', 'Indore', 'Food and drinks', 'fits', 'done', datetime('now', '-6 days'), 1, 118)");
}
/** The made-up visitors for the page Data. They go directly into the test database, because nobody can visit the website 45 days ago. */
export function loadVisitors() {
  const v = visitors;
  const visit = (i) => `made-up-${i % v.visits}`;
  const day = (i) => ((i % v.visits) * 17) % 45; // every visit happens on one of the last 45 days
  const events = [];
  const add = (kind, many, more = {}, start = 0) => {
    for (let i = start; i < start + many; i++) events.push({ kind, visit: visit(i), day: day(i), business: null, detail: '', results: null, category: '', city: '', ...more });
  };
  add('page', v.visits, { detail: '/' });
  add('invite-seen', v.inviteSeen);
  add('invite-opened', v.inviteOpened);
  add('share', v.cardsShared, { detail: 'card' });
  for (const [detail, many] of Object.entries(v.news)) add('news', many, { detail });
  const ids = Object.fromEntries(sql('SELECT business_id, name FROM live_businesses').map((b) => [b.name, b.business_id]));
  Object.entries(v.businesses).forEach(([name, [opened, orders, shares]], n) => {
    if (!ids[name]) return; // some tests load only a few businesses
    for (const [kind, many] of [['page', opened], ['order', orders], ['share', shares]]) add(kind, many, { business: ids[name], detail: kind === 'page' ? '/b' : '' }, n * 131);
  });
  v.searches.forEach(([detail, category, city, results, many], n) => add('search', many, { detail, category, city, results }, n * 97));
  for (const c of v.contacts) events.push({ kind: 'contact', visit: '', day: c.days, business: null, detail: c.email ? 'email' : 'whatsapp', results: null, category: '', city: '' });
  const field = (name) => `json_extract(value, '$.${name}')`;
  const fields = (names) => names.map(field).join(', ');
  sql(`INSERT INTO events (created_at, kind, visit, business_id, detail, results, category, city) SELECT datetime('now', '-' || ${field('day')} || ' days'), ${fields(['kind', 'visit', 'business', 'detail', 'results', 'category', 'city'])} FROM json_each(?)`, JSON.stringify(events));

  const wishes = v.wishes.flatMap(([category, city, many], n) => Array.from({ length: many }, (_, i) => ({ category, city, visit: visit(n * 83 + i), day: day(n * 83 + i) })));
  sql(`INSERT INTO interests (created_at, category, city, visit) SELECT datetime('now', '-' || ${field('day')} || ' days'), ${fields(['category', 'city', 'visit'])} FROM json_each(?)`, JSON.stringify(wishes));
  const needs = v.needs.flatMap(([words, city, many], n) => Array.from({ length: many }, (_, i) => ({ words, city, visit: visit(n * 71 + i), day: day(n * 71 + i) })));
  sql(`INSERT INTO needs (created_at, words, city, visit) SELECT datetime('now', '-' || ${field('day')} || ' days'), ${fields(['words', 'city', 'visit'])} FROM json_each(?)`, JSON.stringify(needs));
  const oldestFirst = [...v.contacts].sort((a, b) => b.days - a.days);
  for (const c of oldestFirst)
    sql("INSERT INTO contacts (name, city, whatsapp, email, wants_updates, agreed_at, created_at) SELECT ?, ?, ?, ?, ?, d, d FROM (SELECT datetime(date('now', '+330 minutes', ?)) AS d)", c.name, c.city, c.whatsapp ?? '', c.email ?? '', c.updates ? 1 : 0, `-${c.days} days`);
}
