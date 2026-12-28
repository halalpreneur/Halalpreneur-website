// Takes the real admin pages out of the test website, filled with made-up founders, for the preview link.
// It also taps the buttons and keeps the page that comes after, so the preview can show it.
import { adminKey, allTicks, loadMadeUp, logIn, madeUp, removeMadeUp, send, sql, startSite } from './local-site.mjs';

export const words = 'WORDS-FROM-THE-FORM'; // the preview puts in what MAS ticked and wrote

export async function readAdminPages() {
  const { site, stop } = await startSite(4334);
  try {
    const cookie = await logIn(site);
    const refs = await loadMadeUp(site, cookie);
    const rows = sql("SELECT ref, status, photos FROM businesses WHERE send_id LIKE '00000000-%'");
    // Only the made-up founders may be in the preview, never something else from the database
    if (sql('SELECT COUNT(*) AS n FROM businesses')[0].n !== rows.length) throw new Error('There are other businesses in the test database. The preview shows only made-up ones.');

    const pages = {};
    const keep = async (address, path, login = cookie) => {
      let html = await fetch(site + path, { headers: { cookie: login } }).then((r) => r.text());
      // The photos came from public/photos, and the preview has those already
      for (const row of rows)
        JSON.parse(row.photos).forEach((name, i) => (html = html.replaceAll(new RegExp(`/admin/photo/${name}-(big|small)`, 'g'), `/photos/${madeUp[refs.indexOf(row.ref)].photos[i]}`)));
      html = html.replaceAll(site, 'https://example.com').replaceAll(encodeURIComponent(site), encodeURIComponent('https://example.com'));
      if (html.includes(adminKey())) throw new Error('The admin key is in a page!');
      pages[address] = html;
    };

    await keep('/admin/login', '/admin', '');
    for (const status of ['new', 'needs a fix', 'approved', 'rejected', 'removed', 'all']) await keep(`/admin/show/${status.replaceAll(' ', '-')}`, `/admin?show=${status}`);
    for (const { ref, status } of rows) {
      await keep(`/admin/${ref}`, `/admin/${ref}`);
      await keep(`/admin/${ref}/edit`, `/admin/${ref}/edit`);
      await keep(`/admin/${ref}/saved`, `/admin/${ref}?done=saved`);
      const old = sql('SELECT status, slug, checked_on, to_founder FROM businesses WHERE ref = ?', ref)[0];
      for (const action of status === 'approved' ? ['fix', 'remove', 'feature'] : ['approve', 'fix', 'reject', 'remove']) {
        const answer = await send(site, '/admin/do', { ref, action, words, ...allTicks }, cookie);
        await keep(`/admin/${ref}/${action}`, answer.headers.get('location'));
        sql('UPDATE businesses SET status = ?, slug = ?, checked_on = ?, to_founder = ?, featured = 0 WHERE ref = ?', ...Object.values(old), ref);
      }
    }
    return pages;
  } finally {
    removeMadeUp();
    stop();
  }
}
