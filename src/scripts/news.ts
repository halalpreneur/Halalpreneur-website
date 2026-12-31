// Notifications on this phone: can it do them, turn them on, turn them off. The page is /news.
// The phone keeps { city, likes, address, at } in its own memory, to show it again.
const place = 'news';
const month = 30 * 86_400_000;
export interface Mine { city: string; likes: string[]; address: string; at: number }

export function mine(): Mine | null {
  try { return JSON.parse(localStorage.getItem(place) || 'null'); } catch { return null; }
}
function remember(what: Mine | null) {
  try { what ? localStorage.setItem(place, JSON.stringify(what)) : localStorage.removeItem(place); } catch {}
}
export const canNotify = () => !!navigator.serviceWorker && 'PushManager' in window && 'Notification' in window;
export const isBlocked = () => Notification.permission === 'denied';

const send = (data: object) =>
  fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(20_000) });
const subscription = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();
const keyOf = (it: PushSubscription) => {
  const key = it.options?.applicationServerKey;
  return key ? btoa(String.fromCharCode(...new Uint8Array(key))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') : '';
};

/** Gives our server the address of this phone and the wish. Gives back what went wrong, or nothing. */
async function tell(it: PushSubscription, city: string, likes: string[], first: boolean, again = false): Promise<string> {
  const { endpoint, keys } = it.toJSON();
  const answer = await send({ action: 'on', address: endpoint, ...keys, key: keyOf(it), city, likes, ahead: -new Date().getTimezoneOffset(), first });
  if (answer.status === 409 && !again) { // we have a new key since this phone joined
    const { key } = (await answer.json()) as { key: string };
    await it.unsubscribe();
    return tell(await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }), city, likes, first, true);
  }
  if (!answer.ok) return ((await answer.json().catch(() => ({}))) as { message?: string }).message || 'It did not go through. Please try again in a few minutes.';
  remember({ city, likes, address: endpoint!, at: Date.now() });
  return '';
}

/** Turns it on. Call it only from a tap: that is the moment when the phone asks "Allow?". */
export async function turnOn(key: string, city: string, likes: string[]): Promise<'on' | 'later' | 'blocked' | { problem: string }> {
  const allowed = await Notification.requestPermission();
  if (allowed !== 'granted') return allowed === 'denied' ? 'blocked' : 'later';
  try {
    const helper = await navigator.serviceWorker.ready;
    let now = await helper.pushManager.getSubscription();
    if (now && keyOf(now) !== key) { await now.unsubscribe(); now = null; }
    now ??= await helper.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const problem = await tell(now, city, likes, !mine());
    if (problem) {
      if (!mine()) await now.unsubscribe();
      return { problem };
    }
    return 'on';
  } catch {
    return { problem: 'Your phone could not turn it on. Please check your internet and tap again.' };
  }
}
/** The proof that it works. The phone makes this one by itself. */
export const sayHello = async (words: string) =>
  (await navigator.serviceWorker.ready).showNotification('It works', { body: words, icon: '/icons/192.png', badge: '/icons/badge.png', tag: 'hello' }).catch(() => {});

export async function turnOff() {
  const address = mine()?.address;
  remember(null);
  const now = await subscription().catch(() => null);
  await now?.unsubscribe().catch(() => false); // from here on nothing arrives, also without internet
  if (now || address) await send({ action: 'off', address: now?.endpoint ?? address }).catch(() => {});
}

/** On every page: is it still on? "Stop these" on the notification itself, or the settings of the phone, can turn it off too. */
export async function lookAgain() {
  const me = mine();
  if (!me || !canNotify()) return;
  const now = await subscription().catch(() => undefined);
  if (now === undefined) return;
  if (!now) return remember(null);
  if (now.endpoint !== me.address || Date.now() - me.at > month) await tell(now, me.city, me.likes, false).catch(() => {});
}
