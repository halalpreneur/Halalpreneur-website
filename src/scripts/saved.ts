// The heart: "Save". One tap keeps the shop on this phone AND counts as one support for the founder.
// So there is one button, not two. A second tap takes both back.
// The list lives only on this phone: { "crumbs-by-sana": { on: true, told: true, at: 1767… } }
import { askInvite } from './invite';

const place = 'saved';
interface Saved { on: boolean; told: boolean; at: number } // told = our server has counted this tap
type List = Record<string, Saved>;

function read(): List {
  try {
    return JSON.parse(localStorage.getItem(place) || '{}') ?? {};
  } catch {
    return {};
  }
}
/** False = this browser blocks its memory, so nothing can be saved. */
function write(list: List): boolean {
  try {
    localStorage.setItem(place, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
/** The addresses (slugs) of the saved shops, the newest first. */
export const savedShops = () => Object.entries(read()).filter(([, s]) => s.on).sort((a, b) => b[1].at - a[1].at).map(([slug]) => slug);

// Somebody came from Instagram's browser to the real one, or from Safari to the app. Each has its own memory, so the
// saved shops come with them: in the address ( ?moved=… , src/scripts/install.ts ) or in a cookie of one day ( /app ).
// They are "told" already: the founder has this support, and it must not count twice.
function takeOver() {
  const address = new URLSearchParams(location.search);
  const cookie = document.cookie.match(/(?:^|; )moved=([a-z0-9.-]*)/)?.[1];
  const isApp = matchMedia('(display-mode: standalone)').matches;
  const moved = [...(address.get('moved') ?? '').split(','), ...(isApp && cookie ? cookie.split('.') : [])].filter((slug) => /^[a-z0-9-]{1,120}$/.test(slug)).slice(0, 30);
  if (moved.length) {
    const list = read();
    moved.reverse().forEach((slug, i) => (list[slug] ??= { on: true, told: true, at: Date.now() + i }));
    write(list);
  }
  if (isApp && cookie) document.cookie = 'moved=; Max-Age=0; Path=/; SameSite=Strict; Secure';
  if (!address.has('moved')) return;
  address.delete('moved');
  history.replaceState(history.state, '', location.pathname + (address.size ? `?${address}` : ''));
}

/** Shows on every heart if its shop is saved. Labels that come later (like on /saved) need this too. */
export function paintHearts(inside: ParentNode = document) {
  const list = read();
  for (const heart of inside.querySelectorAll<HTMLElement>('[data-save]')) {
    const on = !!list[heart.dataset.save!]?.on;
    heart.setAttribute('aria-pressed', String(on));
    const words = heart.querySelector('[data-words]');
    if (words) words.textContent = on ? 'Saved' : 'Save and support';
  }
}

// This browser gets a random number. The server saves it with the business, so each browser counts once.
// The number says nothing about the person, and we use it for nothing else.
function myNumber(): string {
  let number = localStorage.getItem('support-number');
  if (!number) localStorage.setItem('support-number', (number = crypto.randomUUID()));
  return number;
}

const busy = new Set<string>();
/** Tells our server about one tap. Gives back the real count. No internet? Then the next page tries again. */
async function tell(slug: string): Promise<number | undefined> {
  if (busy.has(slug)) return;
  busy.add(slug);
  let count: number | undefined;
  try {
    for (let saved = read()[slug]; saved && !saved.told; saved = read()[slug]) {
      const { on } = saved;
      const answer = await fetch('/api/support', {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({ slug, browser: myNumber(), on }),
      });
      if (answer.status === 429 || answer.status >= 500) break; // too busy now, later again
      count = (await answer.json()).count;
      const list = read();
      if (list[slug]?.on !== on) continue; // tapped again while we were waiting: tell the newest wish
      if (on) list[slug].told = true;
      else delete list[slug];
      if (!write(list)) break;
    }
  } catch {
    // No internet at this moment
  }
  busy.delete(slug);
  return count;
}

const main = document.querySelector('main');
const toast = document.getElementById('toast');
let hide: ReturnType<typeof setTimeout> | undefined;
function say(text: string) {
  if (!toast) return;
  clearTimeout(hide);
  toast.textContent = text;
  toast.classList.add('on');
  hide = setTimeout(() => toast.classList.remove('on'), 3500);
}

async function tap(heart: HTMLElement) {
  const slug = heart.dataset.save!;
  const founder = heart.dataset.founder!;
  const note = heart.closest('.support')?.querySelector<HTMLElement>('.note');
  const list = read();
  const on = !list[slug]?.on;
  list[slug] = { on, told: false, at: Date.now() };
  if (!write(list)) return say('Your browser blocks its memory, so nothing can be saved. Please open this page in another browser.');
  paintHearts();
  say(on ? `Saved on this phone. You support ${founder}.` : 'Not saved any more.');
  dispatchEvent(new CustomEvent('saved', { detail: { slug, on } })); // keep.ts keeps its page for days without internet
  if (on && note) askInvite({ one: 'more like this', city: heart.dataset.city }); // only on the page of a business
  const count = await tell(slug);
  if (note && count !== undefined) note.textContent = supportWords(count, founder, !!read()[slug]?.on);
}
const supportWords = (n: number, founder: string, mine: boolean) =>
  n === 0 ? `Be the first to support ${founder}.`
  : `${mine ? 'JazakAllahu khairan. ' : ''}${n === 1 ? (mine ? `You are the first to support ${founder}.` : `1 person supports ${founder}.`) : `${n.toLocaleString('en-IN')} people support ${founder}.`}`;

// One listener for all hearts, also for labels that the search moves or that come later
main?.addEventListener('click', (event) => {
  const heart = (event.target as Element).closest<HTMLElement>('[data-save]');
  if (heart) void tap(heart);
});
takeOver();
paintHearts();
addEventListener('pageshow', () => paintHearts()); // "Back" can show an old picture of the page
for (const [slug, saved] of Object.entries(read())) if (!saved.told) void tell(slug);
