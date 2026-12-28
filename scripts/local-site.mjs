// Helpers for tests and the preview: starts the website in this session, and fills it with made-up founders.
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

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

// MADE-UP founders. The phone numbers start with +44 7700 900: they are kept free for films, so nobody has them.
// example.com is also a free address that belongs to nobody.
const base = { category: 'Food and drinks', region: 'Telangana', sellsIn: 'my city', stage: 'Launched', orderBy: 'whatsapp', investors: 'no', seconds: 90, promise1: 'yes', promise2: 'yes', promise3: 'yes', promise4: 'yes' };
export const madeUp = [
  { days: 4, photos: ['sample-food.jpg', 'biryani-plate.webp'], founder: 'Rukhsar Khan', name: 'Rukhsar’s Tiffin', line: 'Fresh lunch boxes for offices and students', city: 'Hyderabad', whatsapp: '+44 7700 900101', orderTo: '+44 7700 900101', email: 'rukhsar@example.com', revenue: '₹10,000 to ₹50,000', since: '2023', about: 'I cook lunch every morning and send it to offices near Mehdipatnam. Rice, two curries, salad and something sweet.\n\nEverything is cooked at home on the same day.', why: 'My brother ate outside every day and got sick. I started to pack his lunch. Then his whole office asked for it.', product1: 'Lunch box, 1 day', price1: '120', product2: 'Lunch box, full month', price2: '2800', howToOrder: 'Order before 9 in the morning. Delivery is free near Mehdipatnam.', offer: 'First box for ₹60', 'link-website': 'https://example.com/tiffin', lookingFor: 'Customers\nPeople to work with', proof: '60 lunch boxes every day', investors: 'yes' },
  { days: 2, photos: ['sample-cloth.jpg'], founder: 'Imran Sheikh', name: 'Safa Modest Wear', line: 'Abayas and hijabs for every day', category: 'Fashion and clothing', city: 'Mumbai', region: 'Maharashtra', sellsIn: 'across India', whatsapp: '+44 7700 900102', orderBy: 'website', orderTo: 'https://example.com/safa', about: 'We sew abayas and hijabs in light cloth that does not get hot. Sizes from S to 4XL.', product1: 'Everyday abaya', price1: '1450', product2: 'Hijab, 3 pieces', price2: '600', 'link-website': 'https://example.com/safa', lookingFor: 'Customers' },
  { days: 1, photos: [], founder: 'Test Example', name: 'Double Money Club', line: 'Give ₹10,000 and get 12% every month', category: 'Other', city: 'Delhi', region: 'Delhi', sellsIn: 'online', whatsapp: '+44 7700 900103', orderTo: '+44 7700 900103', about: 'Join our plan and get a fixed return every month. This made-up business breaks the rules, so you can practise Reject.', product1: 'Gold plan', price1: '10000' },
  { days: 0, photos: ['sample-soap.jpg', 'sample-gift.jpg'], founder: 'Zoya Ansari', name: 'نور Skin', line: 'Handmade soap with olive oil', category: 'Beauty and personal care', city: 'Lucknow', region: 'Uttar Pradesh', sellsIn: 'across India', whatsapp: '+44 7700 900104', orderTo: '+44 7700 900104', email: 'zoya@example.com', about: 'Soap made by hand in small batches, with olive oil and black seed. No alcohol and no animal fat.', why: 'Shop soap made my skin dry. I read, tried 14 recipes, and number 15 worked.', product1: 'Olive soap', price1: '180', product2: 'Gift box', price2: 'Ask for price', lookingFor: 'Shops to sell in', proof: '15 tries until the soap was right' },
  { days: 6, then: 'approve', photos: ['sample-wood.jpg'], founder: 'Bilal Rahman', name: 'Rahman Woodcraft', line: 'Quran stands and shelves from old wood', category: 'Gifts and home', city: 'Saharanpur', region: 'Uttar Pradesh', sellsIn: 'across India', whatsapp: '+44 7700 900105', orderTo: '+44 7700 900105', about: 'My father and I cut and polish every piece by hand.', product1: 'Quran stand', price1: '850', proof: 'Three generations of woodwork' },
  { days: 5, then: 'fix', photos: ['sample-tutor.jpg'], founder: 'Ayesha Siddiqa', name: 'Easy Maths with Ayesha', line: 'Online maths classes for class 6 to 10', category: 'Education', city: 'Pune', region: 'Maharashtra', sellsIn: 'online', whatsapp: '+44 7700 900106', orderTo: '+44 7700 900106', about: 'Small classes with 5 students. We start from zero and go slow.', product1: 'Monthly class', price1: 'Ask me' },
];
const sendId = (i) => `00000000-0000-4000-8000-0000000000${String(i + 10)}`;
export const removeMadeUp = () => {
  for (const { id } of sql("SELECT id FROM businesses WHERE send_id LIKE '00000000-%'")) {
    for (const table of ['live_businesses', 'admin_notes']) sql(`DELETE FROM ${table} WHERE business_id = ?`, id);
    sql('DELETE FROM businesses WHERE id = ?', id);
  }
};

/** Sends the made-up founders through the real form, and gives back their numbers. */
export async function loadMadeUp(site, cookie) {
  removeMadeUp();
  const refs = [];
  for (const [i, { days, then, photos, ...answers }] of madeUp.entries()) {
    const form = new FormData();
    form.set('answers', JSON.stringify({ ...base, ...answers, sendId: sendId(i) }));
    photos.forEach((name, n) => {
      const photo = new Blob([readFileSync(`public/photos/${name}`)]);
      for (const size of ['big', 'small']) form.set(`photo${n + 1}-${size}`, photo, name);
    });
    const answer = await fetch(site + '/api/list', { method: 'POST', body: form, headers: { origin: site, 'cf-connecting-ip': `made-up-${Math.random()}` } }).then((r) => r.json());
    if (!answer.ref) throw new Error(`${answers.name}: ${JSON.stringify(answer)}`);
    refs.push(answer.ref);
    sql("UPDATE businesses SET created_at = datetime('now', ?) WHERE ref = ?", `-${days} days`, answer.ref);
    if (then === 'approve') await send(site, '/admin/do', { ref: answer.ref, ...allTicks, action: 'approve' }, cookie);
    if (then === 'fix') await send(site, '/admin/do', { ref: answer.ref, action: 'fix', 'fix-prices': 'yes' }, cookie);
  }
  await send(site, '/admin/do', { ref: refs[0], action: 'note', note: 'I ordered one box to test. It came on time.' }, cookie);
  return refs;
}
export const allTicks = Object.fromEntries(['photos', 'links', 'prices', 'number', 'halal', 'money'].map((key) => [`ok-${key}`, 'yes']));
