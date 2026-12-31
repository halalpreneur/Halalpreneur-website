// Loads the made-up businesses into the test database, or takes them out again.
//   npm run samples          load them
//   npm run samples:remove   take them out. Other businesses stay
// It can't reach the live website: it starts the test website of this session and talks only to that.
import { loadLiveOnes, loadMessages, loadMore, loadTips, loadVisitors, loadWaitingOnes, logIn, removeMadeUp, sql, startSite } from './local-site.mjs';

if (process.env.WORKERS_CI) throw new Error('Made-up businesses are only for testing.');
removeMadeUp();
if (process.argv[2] !== 'remove') {
  const { site, stop } = await startSite(4335);
  try {
    const cookie = await logIn(site);
    await loadLiveOnes(site, cookie);
    const waiting = await loadWaitingOnes(site, cookie);
    await loadMore(site, waiting[4]);
    await loadMessages(site);
    await loadTips(site);
    loadVisitors();
  } finally {
    stop();
  }
}
const count = (table) => sql(`SELECT COUNT(*) AS n FROM ${table}`)[0].n;
console.log(`The test database has ${count('businesses')} businesses. ${count('live_businesses')} of them are on the website.`);
process.exit(0);
