// Counts what happens on the website, so MAS learns what people want.
// Every visit gets a random number. After 30 quiet minutes it is thrown away and the next visit gets a new one.
// The number says nothing about the person, and it is never sent together with a name or a contact.
const quietTime = 30 * 60_000;
interface Visit { id: string; last: number; invited?: boolean; app?: boolean; reel?: string }

function read(): Visit | null {
  try {
    const saved = JSON.parse(localStorage.getItem('visit') || 'null');
    return saved && Date.now() - saved.last < quietTime ? saved : null;
  } catch {
    return null;
  }
}
let now: Visit | null = null; // for browsers that block their memory

function visit(more: Partial<Visit> = {}): Visit {
  now = { ...(read() ?? now ?? { id: crypto.randomUUID() }), ...more, last: Date.now() };
  try {
    localStorage.setItem('visit', JSON.stringify(now));
  } catch {}
  return now;
}
export const visitNumber = () => visit().id;

// Came by a reel link ( /r/<code> )? Then this visit remembers which one, and the address is cleaned.
const reel = new URLSearchParams(location.search).get('reel');
if (reel && /^[a-z0-9-]{2,20}$/.test(reel)) {
  visit({ reel });
  const rest = new URLSearchParams(location.search);
  rest.delete('reel');
  history.replaceState(history.state, '', location.pathname + (rest.size ? `?${rest}` : ''));
}

/** Was the installed app counted in this visit already? */
export function openedBefore() {
  const before = !!visit().app;
  if (!before) visit({ app: true });
  return before;
}
// The invite comes at most once in a visit
export const alreadyInvited = () => !!visit().invited;
export const nowInvited = () => void visit({ invited: true });

// The shops of a founder who opened their private page on this phone. Only the public address, never the secret link.
function ownShops(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem('own') || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
const isOwn = (slug: unknown) => typeof slug === 'string' && ownShops().includes(slug);
export function itIsMine(slug: string) {
  try {
    if (!isOwn(slug)) localStorage.setItem('own', JSON.stringify([...ownShops(), slug].slice(-10)));
  } catch {}
}

/** Tells our server that something happened. Nobody waits for it, and a problem is never shown. */
export function count(kind: string, more: Record<string, unknown> = {}) {
  if (['page', 'order', 'share', 'scan'].includes(kind) && isOwn(more.slug)) return; // a founder's own taps would make the numbers wrong
  send('/api/count', { kind, ...more });
}
export async function send(address: string, data: object): Promise<boolean> {
  try {
    // keepalive = the message still goes out when the visitor leaves the page now
    const answer = await fetch(address, {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visit: visitNumber(), reel: visit().reel, ...data }),
    });
    return answer.ok;
  } catch {
    return false;
  }
}
