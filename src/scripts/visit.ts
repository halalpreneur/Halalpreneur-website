// Counts what happens on the website, so MAS learns what people want.
// Every visit gets a random number. After 30 quiet minutes it is thrown away and the next visit gets a new one.
// The number says nothing about the person, and it is never sent together with a name or a contact.
const quietTime = 30 * 60_000;
interface Visit { id: string; last: number; invited?: boolean; app?: boolean }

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

/** Was the installed app counted in this visit already? */
export function openedBefore() {
  const before = !!visit().app;
  if (!before) visit({ app: true });
  return before;
}
// The invite comes at most once in a visit
export const alreadyInvited = () => !!visit().invited;
export const nowInvited = () => void visit({ invited: true });

/** Tells our server that something happened. Nobody waits for it, and a problem is never shown. */
export function count(kind: string, more: Record<string, unknown> = {}) {
  send('/api/count', { kind, ...more });
}
export async function send(address: string, data: object): Promise<boolean> {
  try {
    // keepalive = the message still goes out when the visitor leaves the page now
    const answer = await fetch(address, {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ visit: visitNumber(), ...data }),
    });
    return answer.ok;
  } catch {
    return false;
  }
}
