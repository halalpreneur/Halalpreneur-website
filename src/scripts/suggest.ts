// Runs the page "I know a good shop" ( /suggest ).
import { checkTip } from '../data/tips';
import { cityBox, savedCity } from './city-box';
import { fontsReady } from './draw-card';
import { drawTip } from './draw-kit';
import { showError } from './form-parts';
import { humanCheck } from './human-check';
import { keepTip, myTips } from './tip-news';
import { count } from './visit';

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = byId<HTMLFormElement>('tip');
const button = form.querySelector<HTMLButtonElement>('button')!;
const problem = form.querySelector<HTMLElement>('[role=alert]')!;
const human = humanCheck(form.querySelector('[data-human]')!);
let start = Date.now();
const city = cityBox(byId<HTMLInputElement>('city'), () => showError(form.querySelector('[data-q=city]')!));
if (savedCity()) city.set(savedCity()); // often the shop is in the same city
form.addEventListener('focusin', () => void human.ask(), { once: true });
form.addEventListener('input', (event) => {
  const place = (event.target as HTMLElement).closest<HTMLElement>('.wrong');
  if (place) showError(place);
});

function wrong(field: string, message: string) {
  const place = field && form.querySelector<HTMLElement>(`[data-q="${field}"]`);
  if (!place) return void (problem.textContent = message);
  showError(place, message);
  place.querySelector('input')!.focus();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  problem.textContent = '';
  for (const place of form.querySelectorAll<HTMLElement>('[data-q]')) showError(place);
  const answers = Object.fromEntries(new FormData(form));
  const { tip, field, message } = checkTip(answers);
  if (!tip) return wrong(field, message);
  button.disabled = true;
  button.textContent = 'Sending…';
  await human.ask();
  const ticket = crypto.randomUUID();
  let result: { ok?: boolean; already?: { name: string; slug: string } | null; field?: string; message?: string; again?: boolean };
  try {
    const answer = await fetch('/api/suggest', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({ ...answers, ticket, seconds: (Date.now() - start) / 1000, human: human.token() }),
    });
    result = await answer.json();
  } catch {
    result = { message: 'It did not go through. Please check your internet and tap again. Your words are still here.' };
  }
  button.disabled = false;
  button.textContent = 'Send this shop to us';
  if (result.again) human.again();
  if (!result.ok) return wrong(result.field ?? '', result.message ?? 'It did not go through. Please try again in a few minutes.');
  if (!result.already) keepTip({ ticket, shop: tip.shop });
  thank(tip.shop, result.already);
});

function thank(shop: string, already?: { name: string; slug: string } | null) {
  byId('tip-start').hidden = true;
  byId('tip-thanks').hidden = false;
  const text = byId('tip-text');
  if (already) {
    text.textContent = `Good news: ${already.name} is here already. `;
    text.append(Object.assign(document.createElement('a'), { href: `/b/${already.slug}`, textContent: 'See the page' }));
  } else text.textContent = `We look at ${shop} and write to the owner. If they say yes, you see it here on this phone, because you started it.`;

  // One match for every shop you told us about
  const mine = myTips().length;
  const matches = byId('my-matches');
  matches.hidden = !mine;
  matches.setAttribute('aria-label', mine === 1 ? 'You lit 1 match' : `You lit ${mine} matches`);
  matches.replaceChildren(...Array.from({ length: Math.min(mine, 12) }, () => document.createElement('i')), Object.assign(document.createElement('b'), { textContent: mine === 1 ? 'Your first match is lit' : `${mine} matches lit by you` }));
  scrollTo(0, 0);
  byId('tip-title').focus({ preventScroll: true });
  void picture();
}

let file: File | undefined;
async function picture() {
  const image = document.querySelector<HTMLImageElement>('#tip-thanks img')!;
  if (!image.hidden) return;
  await fontsReady();
  const canvas = document.createElement('canvas');
  drawTip(canvas, `${location.host}/suggest`);
  byId<HTMLAnchorElement>('save-tip').href = image.src = canvas.toDataURL('image/png');
  image.hidden = false;
  canvas.toBlob((blob) => {
    if (!blob) return;
    file = new File([blob], 'i-know-a-good-shop.png', { type: 'image/png' });
    byId('share-tip').hidden = !navigator.canShare?.({ files: [file] });
  });
}
byId('share-tip').addEventListener('click', async () => {
  try {
    await navigator.share({ files: [file!], text: `I told Halalpreneur about a good Muslim-owned shop. Which one do you know? ${location.origin}/suggest` });
    count('share');
  } catch {} // the menu was closed
});
byId('save-tip').addEventListener('click', () => count('share'));

byId('tip-again').addEventListener('click', () => {
  byId('tip-start').hidden = false;
  byId('tip-thanks').hidden = true;
  byId<HTMLInputElement>('shop').value = byId<HTMLInputElement>('instagram').value = '';
  start = Date.now();
  byId('shop').focus();
});
