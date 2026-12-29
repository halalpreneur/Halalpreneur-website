// Helpers for tests and the preview: starts the website in this session, and fills it with made-up businesses.
// Everything here works only with the test website and the test database inside this session.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { rolldown } from 'rolldown'; // comes with Astro
import { introRequests, liveBusinesses, reports, waitingFounders } from '../test-data/made-up.mjs';

export const adminKey = () => readFileSync('.dev.vars', 'utf8').match(/^ADMIN_KEY=(.*)$/m)[1].trim();

export async function startSite(port) {
  const site = `http://localhost:${port}`;
  const server = spawn('npx', ['astro', 'preview', '--port', String(port), '--ignore-lock'], { stdio: 'ignore', detached: true });
  const stop = () => { try { process.kill(-server.pid); } catch { /* already gone */ } };
  process.on('exit', stop);
  for (let i = 0; i < 75; i++) {
    if (await fetch(site + '/api/list').then((r) => r.ok, () => false)) return { site, stop };
    await new Promise((done) => setTimeout(done, 200));
  }
  throw new Error('The website did not start. Run "npm run setup" first.');
}

// The local database is a file. We open it directly to see what was really saved.
export function sql(text, ...values) {
  const folder = '.cloudflare/state/v3/d1/miniflare-D1DatabaseObject';
  const db = new DatabaseSync(`${folder}/${readdirSync(folder).find((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite')}`);
  try {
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

/** Sends something to our /api like the script on a page does. */
export const sendJson = (site, path, data, more = {}) =>
  fetch(site + path, { method: 'POST', body: JSON.stringify(data), headers: { 'content-type': 'application/json', origin: site, 'cf-connecting-ip': `test-${Math.random()}`, ...more } });

/** Reads one of our own code files. "cloudflare:workers" exists only on Cloudflare, so we pretend it. */
export async function load(path) {
  const pretend = {
    name: 'pretend-cloudflare',
    resolveId: (id) => (id === 'cloudflare:workers' ? id : null),
    load: (id) => (id === 'cloudflare:workers' ? 'export const env = globalThis.testSettings;' : null),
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
export const photoFile = (name) => ['test-data/photos/', 'public/photos/'].map((folder) => folder + name).find((path) => existsSync(path));

export function removeMadeUp() {
  for (const { id } of sql(`SELECT id FROM businesses WHERE ${isMadeUp}`)) {
    for (const table of ['live_businesses', 'admin_notes', 'supports', 'reports', 'intro_requests']) sql(`DELETE FROM ${table} WHERE business_id = ?`, id);
    sql('DELETE FROM businesses WHERE id = ?', id);
  }
  sql("DELETE FROM intro_requests WHERE email LIKE '%@example.com'"); // example.com belongs to nobody, so these are made up too
}

/** Sends one made-up business through the real founder form, with its photos. Gives back its number. */
async function sendOne(site, { photos, face, day, supports, featured, days, then, ...answers }, i) {
  const form = new FormData();
  form.set('answers', JSON.stringify({ ...answers, sendId: mark + String(i).padStart(12, '0') }));
  const add = (field, name) => {
    for (const size of ['big', 'small']) form.set(`${field}-${size}`, new Blob([readFileSync(photoFile(name))]), name);
  };
  photos.forEach((name, n) => add(`photo${n + 1}`, name));
  if (face) add('founderPhoto', face);
  const answer = await fetch(site + '/api/list', { method: 'POST', body: form, headers: { origin: site, 'cf-connecting-ip': `made-up-${Math.random()}` } }).then((r) => r.json());
  if (!answer.ref) throw new Error(`${answers.name}: ${JSON.stringify(answer)}`);
  return answer.ref;
}
export const approve = (site, cookie, ref) => send(site, '/admin/do', { ref, ...allTicks, action: 'approve' }, cookie);

/** The 10 businesses of the test website, sent but not approved yet. */
export async function sendLiveOnes(site) {
  const refs = [];
  for (const [i, b] of liveBusinesses.entries()) {
    const ref = await sendOne(site, b, i + 1);
    const { id } = sql('SELECT id FROM businesses WHERE ref = ?', ref)[0];
    sql("WITH RECURSIVE n (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?) INSERT INTO supports (business_id, browser_id) SELECT ?, 'made-up-' || i FROM n", b.supports, id);
    refs.push(ref);
  }
  return refs;
}
/** Taps Approve in admin, like MAS. Then it puts the day of the check back, so the order is always the same. */
export async function approveLiveOne(site, cookie, ref, i) {
  const { day, featured } = liveBusinesses[i];
  await approve(site, cookie, ref);
  if (featured) await send(site, '/admin/do', { ref, action: 'feature' }, cookie);
  sql('UPDATE businesses SET checked_on = ? WHERE ref = ?', day, ref);
  sql('UPDATE live_businesses SET checked_on = ? WHERE business_id = (SELECT id FROM businesses WHERE ref = ?)', day, ref);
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

/** A report and an investor request, sent through the real forms. */
export async function loadMessages(site) {
  for (const report of reports) await sendJson(site, '/api/report', { ...report, seconds: 60 });
  for (const request of introRequests) await sendJson(site, '/api/intro', { ...request, agree: 'yes', seconds: 60 });
}
