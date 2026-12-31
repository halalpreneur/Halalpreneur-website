// Everything about "Add to my phone": which phone is this, are we inside Instagram, and may we ask now?
import { savedShops } from './saved';
import { count } from './visit';

const agent = navigator.userAgent;
// A new iPad says it is a Mac, but a Mac has no touch screen
export const phone: 'iphone' | 'android' | 'laptop' = /iPhone|iPod|iPad/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1) ? 'iphone' : /Android/.test(agent) ? 'android' : 'laptop';

/** Opened from the home screen, like an app. */
export const isApp = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

// Instagram and others open links in a small browser of their own. A website can't be installed there.
const others: [RegExp, string][] = [
  [/Instagram/, 'Instagram'], [/Barcelona/, 'Threads'], [/FBAN|FBAV|FB_IAB/, 'Facebook'], [/TikTok|musical_ly|Bytedance/i, 'TikTok'],
  [/Snapchat/, 'Snapchat'], [/LinkedInApp/, 'LinkedIn'], [/; wv\)/, 'another app'],
];
/** The name of the app we are inside. Empty = a real browser. */
export const inside = isApp ? '' : (others.find(([sign]) => sign.test(agent))?.[1] ?? '');
export const browserName = phone === 'iphone' ? 'Safari' : 'Chrome';

/** The page /app (or /news) in the real browser. The saved shops go with it, because each browser has its own memory. */
export function outside(): string {
  const shops = savedShops().slice(0, 30).join();
  return `${location.origin}${document.getElementById('news') ? '/news' : '/app'}${shops ? `?moved=${shops}` : ''}`;
}
/** Links that jump out of Instagram into the real browser. No official way exists, so we have more than one, and none is sure. */
export function waysOut(): string[] {
  const url = outside();
  const bare = url.replace(/^https?:\/\//, '');
  if (phone === 'android') return [`intent://${bare}#Intent;scheme=https;package=com.android.chrome;end`, `intent://${bare}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`];
  const safari = `x-safari-https://${bare}`;
  const meta = `instagram://extbrowser/?url=${encodeURIComponent(url)}`;
  return inside === 'Instagram' ? [meta, safari] : [safari];
}

// ---------- The browser can add it with one tap (most Android phones) ----------
interface AskEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
let browserAsks: AskEvent | undefined;
addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault(); // not now: only when the visitor taps our button
  browserAsks = event as AskEvent;
  dispatchEvent(new Event('can-install'));
});
addEventListener('appinstalled', () => { done(); count('app', { step: 'added' }); });
export const oneTap = () => !!browserAsks;
/** Opens the question of the browser. "no" = the browser has none now, so we show the steps. */
export async function add(): Promise<'yes' | 'later' | 'no'> {
  if (!browserAsks) return 'no';
  const event = browserAsks;
  browserAsks = undefined; // the browser allows it only once
  try {
    await event.prompt();
    if ((await event.userChoice).outcome === 'accepted') { done(); return 'yes'; }
  } catch { return 'no'; }
  wait(4);
  return 'later';
}

// ---------- May we ask? Never at once, never again and again ----------
const place = 'app-ask';
const week = 7 * 86_400_000;
interface Asked { times: number; next: number; done?: boolean }
function read(): Asked {
  try { return { times: 0, next: 0, ...JSON.parse(localStorage.getItem(place) || '{}') }; } catch { return { times: 0, next: 0 }; }
}
/** False = this browser blocks its memory. Then we do not ask at all, or we would ask every time. */
function write(more: Partial<Asked>): boolean {
  try { localStorage.setItem(place, JSON.stringify({ ...read(), ...more })); return true; } catch { return false; }
}
export const done = () => void write({ done: true });
export const wait = (weeks: number) => void write({ next: Date.now() + weeks * week });

export function mayAsk(): boolean {
  const { times, next, done } = read();
  if (isApp || phone === 'laptop' || done || times >= 3 || Date.now() < next) return false;
  // On Android a real browser must be able to do it. If not, it is there already, or this browser can't
  return !!inside || phone === 'iphone' || oneTap();
}
/** We showed it. No answer at all counts like a small "not now". */
export const nowAsked = () => write({ times: read().times + 1, next: Date.now() + 2 * week });
/** "Not now": 4 weeks of rest. The second time 12 weeks. After the third time we never ask again. */
export const notNow = () => wait(read().times > 1 ? 12 : 4);
