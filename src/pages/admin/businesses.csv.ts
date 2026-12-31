// The download with all businesses ( /admin/businesses.csv ). It holds private answers, so only MAS gets it.
import type { APIRoute } from 'astro';
import { csv } from '../../data/csv';
import { buyingFacts } from '../../data/listing';
import { statusNames } from '../../data/review';
import { readAll, type Row } from '../../server/businesses';
import { keepPrivate, stopStrangers } from '../../server/login';

export const prerender = false;

// The title of each column, and what goes in it
const columns: [string, (b: Row & { notes: string[] }) => unknown][] = [
  ['Number', (b) => b.ref],
  ['Status', (b) => statusNames[b.status]],
  ['Business', (b) => b.name],
  ['Founder', (b) => b.founder],
  ['PRIVATE WhatsApp', (b) => b.private_whatsapp],
  ['PRIVATE email', (b) => b.private_email],
  ['PRIVATE income in a month', (b) => b.private_revenue],
  ['In one line', (b) => b.line],
  ['Category', (b) => b.category],
  ['City', (b) => b.city],
  ['State or country', (b) => b.region],
  ['Sells', (b) => b.sells_in],
  ['Stage', (b) => b.stage],
  ['Since', (b) => b.since],
  ['About', (b) => b.about],
  ['Why', (b) => b.why],
  ['Products', (b) => b.products.map((p) => `${p.name}: ${p.price}`).join('\n')],
  ['Search words', (b) => b.search_words],
  ['Offer', (b) => b.offer],
  ['Order by', (b) => b.order_by],
  ['Order number or link', (b) => b.order_to],
  ['How to order', (b) => b.how_to_order],
  ...buyingFacts.map((f): [string, (b: Row) => unknown] => [f.title, (b) => b[f.column]]),
  ['Links', (b) => b.links.map((l) => `${l.name}: ${l.url}`).join('\n')],
  ['Looking for', (b) => b.looking_for.join(', ')],
  ['Proud of', (b) => b.proof],
  ['Open to investors', (b) => (b.open_to_investors ? 'yes' : 'no')],
  ['Photos', (b) => b.photos.length],
  ['Page', (b) => b.slug && `/b/${b.slug}`],
  ['Featured', (b) => (b.featured ? 'yes' : 'no')],
  ['Sent on (UTC)', (b) => b.created_at],
  ['On the website since', (b) => b.live_since],
  ['Checked on', (b) => b.checked_on],
  ['Ticked', (b) => b.ticked.join(', ')],
  ['Ticked the 4 boxes on (UTC)', (b) => b.agreed_at],
  ['PRIVATE message to founder', (b) => b.to_founder],
  ['PRIVATE notes', (b) => b.notes.join('\n')],
];

export const GET: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  const rows = (await readAll()).map((b) => columns.map(([, value]) => value(b)));
  const headers = new Headers({ 'Content-Type': 'text/csv; charset=utf-8' });
  keepPrivate(headers);
  headers.set('Content-Disposition', `attachment; filename="halalpreneur-${new Date().toISOString().slice(0, 10)}.csv"`);
  return new Response(csv([columns.map(([title]) => title), ...rows]), { headers });
};
