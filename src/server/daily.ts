// The one short email a day: everything that waits for MAS in admin. Cloudflare starts it, see src/worker.ts
import { siteAddress } from '../data/address';
import { env } from 'cloudflare:workers';
import { dailyEmail } from '../data/email';
import { cleanAsks } from './asks';
import { sendEmail } from './notify';

/** What waits, how to say it, and where it is in the database. */
const lists = [
  { one: 'new business', many: 'new businesses', from: "businesses WHERE status = 'new' AND friday = 0", since: 'created_at' },
  // Only on Friday morning: these wait on purpose until then
  { one: 'shop for the Friday Drop', many: 'shops for the Friday Drop', from: "businesses WHERE friday = 1 AND strftime('%w', 'now', '+330 minutes') = '5'", since: 'updated_at' },
  { one: 'change from a founder', many: 'changes from founders', from: 'additions', since: 'created_at' },
  { one: 'delete request', many: 'delete requests', from: "businesses WHERE delete_asked <> '' AND status NOT IN ('removed', 'rejected')", since: 'delete_asked' },
  { one: 'bazaar offer to check', many: 'bazaar offers to check', from: 'bazaar_shops WHERE waiting = 1', since: 'changed_at' },
  { one: 'shop tip', many: 'shop tips', from: "shop_tips WHERE status = 'new' AND business_id IS NULL", since: 'created_at' },
  { one: 'new rating', many: 'new ratings', from: "ratings WHERE stars IS NOT NULL AND status = 'waiting'", since: 'rated_at' },
  { one: 'customer request to check', many: 'customer requests to check', from: "asks WHERE status = 'new' AND ends >= date('now', '+330 minutes')", since: 'created_at' },
  { one: 'new answer for a customer', many: 'new answers for customers', from: 'ask_answers WHERE seen = 0', since: 'created_at' },
  { one: 'report', many: 'reports', from: "reports WHERE status = 'new'", since: 'created_at' },
  { one: 'investor request', many: 'investor requests', from: "intro_requests WHERE status = 'new'", since: 'created_at' },
];

/** Sends the email, or nothing when nothing waits. Gives back what happened, for the log. */
export async function dailyMail(): Promise<string> {
  await cleanAsks(); // old requests of customers go, with the name and the number
  const found = await env.DB.batch<{ count: number; days: number | null }>(
    lists.map((l) => env.DB.prepare(`SELECT COUNT(*) AS count, CAST(julianday('now') - julianday(MIN(${l.since})) AS INTEGER) AS days FROM ${l.from}`)),
  );
  const waiting = lists.map((l, i) => ({ one: l.one, many: l.many, count: found[i].results[0].count, days: found[i].results[0].days ?? 0 }));
  const email = dailyEmail(waiting, siteAddress(env.SITE_URL));
  if (!email) return 'Nothing waits, so there is no email today.';
  // Cloudflare can start this twice by mistake. With the day as id, Resend sends it once.
  const sent = await sendEmail(email, `daily-${new Date().toISOString().slice(0, 10)}`);
  return `${sent ? 'Sent' : 'Not sent'}: ${email.subject}`;
}
