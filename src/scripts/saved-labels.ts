// Puts the labels of the saved shops on the page ( /saved and /me ). This phone knows only their addresses.
// The labels come fresh from our server, so a price is never old and a removed shop is not there.
// Without internet the helper of the phone gives the last ones, and says from which day they are.
import { paintHearts, savedShops } from './saved';

/** The words above old labels. */
export const keptText = (box: HTMLElement) => `You are offline. These shops are as they were on ${box.dataset.keptOn}. Prices may be different today, so ask the founder.`;

/** Gives back how many labels are shown. null = no internet. */
export async function showSaved(box: HTMLElement, most = 60): Promise<number | null> {
  const shops = savedShops().slice(0, most);
  if (!shops.length) return 0;
  try {
    const answer = await fetch(`/saved/labels?shops=${shops.join()}`, { signal: AbortSignal.timeout(15_000) });
    if (!answer.ok) return null;
    box.innerHTML = await answer.text(); // made by our own server from public answers
    const day = Number(answer.headers.get('X-Kept-On'));
    if (day) box.dataset.keptOn = new Date(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
    paintHearts(box);
    return box.children.length;
  } catch {
    return null;
  }
}
