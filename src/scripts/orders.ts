// Remembers on THIS phone where the visitor tapped order, so we can ask later "How was it?".
// Each business gets its own random number (the ticket). Our server cannot see that two tickets are one person.
import { waitHours } from '../data/rating';

const place = 'orders';
const hour = 3_600_000;
interface Order {
  ticket: string;
  name: string;
  at: number; // when order was tapped. 0 = came only by the founder's link
  known?: boolean; // our server has saved the tap
  rated?: boolean;
  never?: boolean; // "I did not order"
  later?: number; // "Not now": do not ask before this time
}

const read = (): Record<string, Order> => {
  try { return JSON.parse(localStorage.getItem(place) || '{}'); } catch { return {}; }
};
/** False = this browser blocks its memory. Then we could not stop a second rating. */
function change(slug: string, more: Partial<Order>): boolean {
  const all = read();
  all[slug] = { ...(all[slug] ?? { ticket: crypto.randomUUID(), name: '', at: 0 }), ...more };
  try { localStorage.setItem(place, JSON.stringify(all)); return true; } catch { return false; }
}

async function tellServer(slug: string) {
  try {
    const answer = await fetch('/api/order', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, ticket: read()[slug].ticket }),
    });
    if (answer.ok) change(slug, { known: true, at: Date.now() });
  } catch {
    // No internet at this moment. sendMissing() tries again at the next page.
  }
}
export const sendMissing = () => { for (const [slug, o] of Object.entries(read())) if (o.at && !o.known) void tellServer(slug); };

export function tappedOrder(slug: string, name: string) {
  const old = read()[slug];
  if (old?.rated) return;
  if (old?.known) return void change(slug, { never: false }); // ordered again before rating: the first tap counts
  if (change(slug, { name, at: Date.now() })) void tellServer(slug);
}

const isDue = (o: Order) => !!o.known && !o.rated && !o.never && Date.now() - o.at > waitHours * hour;

/** What should we ask about now? On the page of a business only about that one. After 60 days we stop asking. */
export function orderToRate(only?: string): (Order & { slug: string }) | undefined {
  return Object.entries(read())
    .filter(([slug, o]) => isDue(o) && (only ? slug === only : (o.later ?? 0) < Date.now() && Date.now() - o.at < 60 * 24 * hour))
    .map(([slug, o]) => ({ ...o, slug }))
    .sort((a, b) => b.at - a.at)[0];
}
/** Ordered here, but it is too early to rate. */
export const isWaiting = (slug: string) => { const o = read()[slug]; return !!o?.at && !o.rated && !o.never && !isDue(o); };

export const didRate = (slug: string) => !!read()[slug]?.rated;
export const nowRated = (slug: string) => change(slug, { rated: true });
export const notNow = (slug: string) => change(slug, { later: Date.now() + 3 * 24 * hour });
export const didNotOrder = (slug: string) => change(slug, { never: true });
/** The ticket for the founder's link. The same one as from the order button, so one phone rates once. Empty = no memory. */
export const ticketFor = (slug: string, name: string) => (change(slug, { name }) ? read()[slug].ticket : '');
