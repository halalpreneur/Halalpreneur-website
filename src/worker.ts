// Where Cloudflare starts our website. "fetch" = somebody opens a page: Astro does everything.
// "scheduled" = a clock rings (the times are in cloudflare.config.ts):
//   every minute -> the next small group of notifications, when MAS sent a message
//   once a day   -> the daily email to MAS
import { handle } from '@astrojs/cloudflare/handler';
import { dailyMail } from './server/daily';
import { sendGroup } from './server/news';
import { tablesReady } from './server/tables';

export default {
  fetch: handle,
  async scheduled(clock) {
    await tablesReady();
    if (clock.cron === '* * * * *') await sendGroup();
    else console.log(await dailyMail());
  },
} satisfies ExportedHandler<Cloudflare.Env>;
