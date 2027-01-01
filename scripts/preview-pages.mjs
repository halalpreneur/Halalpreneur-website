// Takes the real pages out of the test website, filled with made-up businesses, for the preview link.
import { readFileSync } from 'node:fs';
import { renderSVG } from 'uqr';
import { founderAddedMore, waitingFounders, liveBusinesses } from '../test-data/made-up.mjs';
import { adminKey, allTicks, answerAsk, dayFrom, loadBazaar, loadAsk, loadReels, threeForNikah, approveLiveOne, isMadeUp, loadMessages, loadMore, loadPhones, loadTips, loadVisitors, loadWaitingOnes, logIn, removeMadeUp, send, sendLiveOnes, sql, startSite } from './local-site.mjs';

export const words = 'WORDS-FROM-THE-FORM'; // the preview puts in what MAS ticked and wrote

/** Both parts of the preview: the public pages with 0, 1, 5 and 11 businesses, and admin. */
export async function readPages(finished) {
  // Only made-up businesses may be in the preview, never something else from the database
  if (sql(`SELECT COUNT(*) AS n FROM businesses WHERE NOT ${isMadeUp}`)[0].n) throw new Error('There are other businesses in the test database. The preview shows only made-up ones.');
  removeMadeUp();
  const { site, stop } = await startSite(4334);
  try {
    const cookie = await logIn(site);
    const sets = await readPublicPages(site, cookie, finished);
    const data = await readDataPages(site, cookie); // now, because all 11 businesses are still there
    // One request of a made-up customer, two founders chosen. One answers before their page is read, one after it
    const ask = await loadAsk(site, cookie, ['zaytoon-kitchen', 'crumbs-by-sana']);
    loadReels();
    const mine = await readFounderPages(site); // now, with the made-up visitors in it
    data.pages['/admin/bazaar'] = (await fetch(site + '/admin/bazaar', { headers: { cookie } }).then((r) => r.text()))
      .replace(/<a href="\/admin\/HP-[^>]*>([^<]*)<\/a>/g, '$1').replaceAll(/(\/|%2F)my(\/|%2F)[\da-f]{24}/g, '$1my$2example')
      .replaceAll(site, 'https://example.com').replaceAll(encodeURIComponent(site), encodeURIComponent('https://example.com'));
    await answerAsk(site, 'crumbs-by-sana', ask.ref, { price: '₹160 each', message: 'A small cake and dates in each box.' });
    const asks = await readAskPages(site, cookie, ask);
    const putBack = threeForNikah(); // for one page only: a page for Google needs 3 shops in one city
    const google = await fetch(site + '/find/nikah-shops-in-hyderabad').then((r) => r.text());
    putBack();
    asks.pages['/find/example'] = google.replaceAll(/\/photo\/([a-z0-9-]+)\/[\w-]+-(big|small)/g, (_, slug) => {
      const [{ name }] = sql('SELECT name FROM live_businesses WHERE slug = ?', slug);
      return `/photos/${liveBusinesses.find((b) => b.name === name).photos[0]}`;
    }).replaceAll(site, 'https://example.com');
    Object.assign(mine, asks.pages);
    Object.assign(data.pages, asks.admin);
    for (const set of Object.values(sets)) Object.assign(set, mine);
    removeMadeUp();
    const admin = await readAdminPages(site, cookie);
    // The rating link of Rahman Woodcraft, the live business in admin
    const code = sql("SELECT code FROM rate_links JOIN live_businesses USING (business_id) WHERE slug = 'rahman-woodcraft'")[0].code;
    const rate = await fetch(`${site}/rate/${code}`).then((r) => r.text());
    for (const set of Object.values(sets)) Object.assign(set, { '/rate/example': rate });
    return { sets, admin: { ...data.pages, ...admin }, contactsFile: data.contactsFile };
  } finally {
    removeMadeUp();
    stop();
  }
}

// The customer's private page, and the admin pages of requests and reels
async function readAskPages(site, cookie, { code, ref }) {
  const live = sql('SELECT slug, photos FROM live_businesses');
  const read = async (path) => {
    let html = await fetch(site + path, { headers: { cookie } }).then((r) => r.text());
    for (const row of live) {
      const { photos } = liveBusinesses.find((b) => b.name === sql('SELECT name FROM live_businesses WHERE slug = ?', row.slug)[0].name);
      JSON.parse(row.photos).forEach((saved, i) => (html = html.replaceAll(`/photo/${row.slug}/${saved.split('/')[1]}-small`, `/photos/${photos[i]}`)));
    }
    return html.replaceAll(code, 'example').replaceAll(/(\/|%2F)my(\/|%2F)[\da-f]{24}/g, '$1my$2example')
      .replaceAll(site, 'https://example.com').replaceAll(encodeURIComponent(site), encodeURIComponent('https://example.com'));
  };
  return {
    pages: { '/ask/example': await read(`/ask/${code}`) },
    admin: { '/admin/asks': await read('/admin/asks'), [`/admin/asks/${ref}`]: await read(`/admin/asks/${ref}`), '/admin/reels': await read('/admin/reels') },
  };
}

// The private page of one founder, in the four states: live, new, needs a fix and taking a break
async function readFounderPages(site) {
  const slug = 'crumbs-by-sana';
  const [row] = sql('SELECT b.* FROM businesses b JOIN live_businesses l ON l.business_id = b.id WHERE l.slug = ?', slug);
  const [{ code: rateCode }] = sql('SELECT code FROM rate_links WHERE business_id = ?', row.id);
  const { photos, face, productPhotos = {} } = liveBusinesses.find((b) => b.name === row.name);
  const files = [...JSON.parse(row.photos).map((saved, i) => [saved, photos[i]]), [row.founder_photo, face], ...JSON.parse(row.products).map((p, i) => [p.photo, productPhotos[i + 1]])];
  sql('DELETE FROM additions');
  const read = async (path) => {
    let html = await fetch(site + path).then((r) => r.text());
    for (const [saved, file] of files) if (saved && file) html = html.replaceAll(`/my/${row.more_code}/photo/${saved.split('/')[1]}`, `/photos/${file}`);
    return html.replaceAll(row.more_code, 'example').replaceAll(rateCode, 'example')
      .replaceAll(site, 'https://example.com').replaceAll(encodeURIComponent(site), encodeURIComponent('https://example.com'));
  };
  const put = (values) => sql(`UPDATE businesses SET status = ?, live_since = ?, seen_on = ?, to_founder = ?, paused_until = ? WHERE id = ?`, ...values, row.id);
  const pages = { '/my/example': await read(`/my/${row.more_code}`), '/my/example/change': await read(`/my/${row.more_code}/change`) };
  for (const [address, values] of [
    ['/my/new', ['new', '', '', '', '']],
    ['/my/fix', ['needs a fix', '', row.live_since, '- Please add the price of each product\n- A clearer first photo', '']],
    ['/my/paused', ['approved', row.live_since, '', '', '9999-12-31']],
  ]) {
    put(values);
    pages[address] = await read(`/my/${row.more_code}`);
  }
  put([row.status, row.live_since, row.seen_on, row.to_founder, row.paused_until]);
  // The same founder before joining the bazaar
  const [joined] = sql('SELECT * FROM bazaar_shops WHERE business_id = ?', row.id);
  sql('DELETE FROM bazaar_shops WHERE business_id = ?', row.id);
  pages['/my/join'] = await read(`/my/${row.more_code}`);
  sql(`INSERT INTO bazaar_shops (${Object.keys(joined).join()}) VALUES (${Object.keys(joined).map(() => '?').join()})`, ...Object.values(joined));
  return pages;
}

// The pages for Google that exist now, read from the sitemap
const findAddresses = async (site) => [...(await fetch(site + '/sitemap.xml').then((r) => r.text())).matchAll(/(\/find\/[a-z0-9-]+)</g)].map((m) => m[1]);

// "finished" = the addresses of pages that are made when we build, like /404
async function readPublicPages(site, cookie, finished) {
  const refs = await sendLiveOnes(site);
  loadBazaar();
  const read = async () => {
    const live = sql('SELECT slug, name, photos, founder_photo, products FROM live_businesses');
    const pages = {};
    for (const address of ['/', '/explore', '/ask', '/investors', '/list', '/list/form', '/member', '/me', '/app', '/saved', '/suggest', '/news', '/friday', '/bazaar', '/about', '/privacy', '/terms', ...finished, ...live.flatMap((b) => [`/b/${b.slug}`, `/b/${b.slug}/kit`]), ...await findAddresses(site)]) {
      let html = await fetch(site + address).then((r) => r.text());
      // The QR code must not lead to our own computer
      if (address === '/app') html = html.replace(/(<div class="qr"[^>]*>)[\s\S]*?<\/svg>/, (_, box) => box + renderSVG('https://example.com/app', { border: 2, whiteColor: '#FFF3DC', blackColor: '#4A0D1A' }));
      if (address === '/news') html = html.replace(/data-key="[^"]*"/, 'data-key="preview"');
      // Back to the names of the photo files, because the preview has those
      for (const row of live) {
        const { photos, face, productPhotos = {} } = liveBusinesses.find((b) => b.name === row.name);
        const put = (saved, file) => (html = html.replaceAll(new RegExp(`/photo/${row.slug}/${saved.split('/')[1]}-(big|small)`, 'g'), `/photos/${file}`));
        JSON.parse(row.photos).forEach((saved, i) => put(saved, photos[i]));
        if (face) put(row.founder_photo, face);
        JSON.parse(row.products).forEach((p, i) => p.photo && put(p.photo, productPhotos[i + 1]));
      }
      // The pictures of the kit carry an address. In the preview that is not our own computer
      pages[address] = html.replaceAll(new RegExp(`${site}(/(?:b/|bazaar)[^"&]*)`, 'g'), 'https://example.com$1');
    }
    return pages;
  };
  // Approve them one by one, like MAS does, and look at the website in between
  const sets = { 0: await read() };
  for (const [i, ref] of refs.entries()) {
    await approveLiveOne(site, cookie, ref, i);
    if (i === 0) sets[1] = await read();
    if (i === 4) sets[5] = await read();
  }
  // The last three opened together on a Friday
  sql("UPDATE live_businesses SET drop_on = '2026-12-25' WHERE business_id IN (SELECT business_id FROM live_businesses ORDER BY business_id DESC LIMIT 3)");
  sets.all = await read();
  // The bazaar before its opening day, and after Eid
  const [round] = sql('SELECT opens, starts, big_day FROM bazaars');
  for (const [name, opens, starts, big] of [['soon', 31, 38, 68], ['over', -40, -32, -1]]) {
    sql('UPDATE bazaars SET opens = ?, starts = ?, big_day = ?', dayFrom(opens), dayFrom(starts), dayFrom(big));
    sets.all[`/bazaar/${name}`] = (await fetch(`${site}/bazaar`).then((r) => r.text())).replaceAll(site, 'https://example.com');
  }
  sql('UPDATE bazaars SET opens = ?, starts = ?, big_day = ?', round.opens, round.starts, round.big_day);
  // And once while the database does not answer
  const live = Object.keys(sets.all).filter((address) => address.startsWith('/b/'));
  sql('ALTER TABLE live_businesses RENAME TO live_businesses_away');
  try {
    sets.off = { ...sets.all };
    for (const address of ['/', '/explore', '/investors', '/list', '/bazaar', ...live]) sets.off[address] = await fetch(site + address).then((r) => r.text());
  } finally {
    sql('ALTER TABLE live_businesses_away RENAME TO live_businesses');
  }
  return sets;
}

// The page Data, for 7 days, 30 days and since the start, with the made-up visitors
async function readDataPages(site, cookie) {
  loadVisitors();
  const get = (path) => fetch(site + path, { headers: { cookie } }).then((r) => r.text());
  const pages = {};
  // These businesses have no admin page in the preview, so their names are only text here
  for (const days of [7, 30, 0]) pages[`/admin/data/${days}`] = (await get(`/admin/data?days=${days}`)).replace(/<a href="\/admin\/HP-[^>]*>([^<]*)<\/a>/g, '$1');
  return { pages, contactsFile: await get('/admin/data/contacts.csv') };
}

// It also taps the buttons and keeps the page that comes after, so the preview can show it.
async function readAdminPages(site, cookie) {
  const refs = await loadWaitingOnes(site, cookie);
  await loadMessages(site);
  await loadTips(site);
  await loadMore(site, refs[4]);
  // The change also takes one photo away, so admin shows that too
  sql("UPDATE additions SET gone = (SELECT json_array(json_extract(photos, '$[0]')) FROM businesses WHERE ref = ?) WHERE business_id = (SELECT id FROM businesses WHERE ref = ?)", refs[4], refs[4]);
  loadPhones(readFileSync('.dev.vars', 'utf8').match(/^PUSH_KEY=(.{16})/m)[1]);
  for (const ref of refs.slice(0, 2)) await send(site, '/admin/do', { ref, action: 'approve', when: 'friday', ...allTicks }, cookie); // two wait for Friday
  const rows = sql(`SELECT ref, status, photos, products FROM businesses WHERE ${isMadeUp}`);
  const pages = {};
  const keep = async (address, path, login = cookie) => {
    let html = await fetch(site + path, { headers: { cookie: login } }).then((r) => r.text());
    // The photos came from public/photos, and the preview has those already
    for (const row of rows) {
      const { photos, productPhotos = {} } = waitingFounders[refs.indexOf(row.ref)];
      const put = (name, file) => (html = html.replaceAll(new RegExp(`/admin/photo/${name}-(big|small)`, 'g'), `/photos/${file}`));
      JSON.parse(row.photos).forEach((name, i) => put(name, photos[i]));
      JSON.parse(row.products).forEach((p, i) => p.photo && put(p.photo, productPhotos[i + 1]));
    }
    html = html.replaceAll(/\/admin\/photo\/[\w-]+\/[\w-]+-(big|small)/g, `/photos/${founderAddedMore.photo}`); // what the founder added
    html = html.replaceAll(site, 'https://example.com').replaceAll(encodeURIComponent(site), encodeURIComponent('https://example.com'));
    html = html.replaceAll(/(\/|%2F)rate(\/|%2F)[\da-f]{12}/g, '$1rate$2example').replaceAll(/(\/|%2F)my(\/|%2F)[\da-f]{24}/g, '$1my$2example').replaceAll(/invite(=|%3D)[\da-f]{16}/g, 'invite$1example'); // one rating page is enough for the preview
    if (html.includes(adminKey())) throw new Error('The admin key is in a page!');
    pages[address] = html;
  };

  await keep('/admin/login', '/admin', '');
  for (const status of ['new', 'friday', 'needs a fix', 'approved', 'rejected', 'removed', 'all']) await keep(`/admin/show/${status.replaceAll(' ', '-')}`, `/admin?show=${status}`);
  await keep('/admin/messages', '/admin/messages');
  await keep('/admin/ratings', '/admin/ratings');
  await keep('/admin/shops', '/admin/shops');
  for (const { ref, status } of rows) {
    await keep(`/admin/${ref}`, `/admin/${ref}`);
    await keep(`/admin/${ref}/edit`, `/admin/${ref}/edit`);
    await keep(`/admin/${ref}/saved`, `/admin/${ref}?done=saved`);
    const old = sql('SELECT status, slug, checked_on, live_since, ticked, to_founder, friday, place_no FROM businesses WHERE ref = ?', ref)[0];
    for (const action of status === 'approved' ? ['approve', 'fix', 'remove', 'feature', 'page-link'] : ['approve', 'friday', 'fix', 'reject', 'remove']) {
      const answer = await send(site, '/admin/do', { ref, ...(action === 'friday' ? { action: 'approve', when: 'friday' } : { action }), words, ...allTicks }, cookie);
      await keep(`/admin/${ref}/${action}`, answer.headers.get('location'));
      sql('UPDATE businesses SET status = ?, slug = ?, checked_on = ?, live_since = ?, ticked = ?, to_founder = ?, friday = ?, place_no = ?, featured = 0 WHERE ref = ?', ...Object.values(old), ref);
    }
  }
  // News, and the Friday Drop before and after
  await keep('/admin/news', '/admin/news');
  await keep('/admin/friday', '/admin/friday');
  await send(site, '/admin/news/do', { action: 'send', sure: 'yes', title: 'Your message', words: 'On the real website your own words stand here.', opens: '/explore' }, cookie);
  await keep('/admin/news/send', '/admin/news?done=sent');
  sql("DELETE FROM news WHERE status = 'sending'");
  await send(site, '/admin/news/do', { action: 'open', sure: 'yes' }, cookie);
  await keep('/admin/news/open', '/admin/friday?done=opened');
  await keep('/admin/news/open-send', '/admin/friday?done=sent');
  return pages;
}
