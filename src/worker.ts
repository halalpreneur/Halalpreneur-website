// Where Cloudflare starts our website. "fetch" = somebody opens a page: Astro does everything.
// "scheduled" = the clock rings once a day (the time is in cloudflare.config.ts): the daily email to MAS.
import { handle } from '@astrojs/cloudflare/handler';
import { dailyMail } from './server/daily';
import { tablesReady } from './server/tables';

export default {
  fetch: handle,
  async scheduled() {
    await tablesReady();
    console.log(await dailyMail());
  },
} satisfies ExportedHandler<Cloudflare.Env>;
