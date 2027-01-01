// The page /bazaar: choosing a stall, and the Story picture that the phone draws.
import { fontsReady } from './draw-card';
import { drawBazaar, type BazaarPicture } from './draw-kit';
import { count } from './visit';

// ---------- The stalls. The address keeps the choice, like /bazaar?stall=dates, so it can be shared ----------
const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-aisle]')];
function choose(key: string) {
  if (!chips.some((c) => c.dataset.aisle === key)) key = '';
  let shown = 0;
  for (const stall of document.querySelectorAll<HTMLElement>('.stall')) {
    stall.hidden = !!key && (key === 'members' ? !stall.dataset.extra : stall.dataset.stall !== key);
    if (!stall.hidden) shown++;
  }
  for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.aisle === key));
  const none = document.getElementById('bz-none');
  if (none) none.hidden = shown > 0 || !key;
  return key;
}
for (const chip of chips)
  chip.addEventListener('click', () => {
    const key = choose(chip.dataset.aisle!);
    history.replaceState(history.state, '', key ? `?stall=${key}` : location.pathname);
  });
if (chips.length) choose(new URLSearchParams(location.search).get('stall') ?? '');

// ---------- The Story picture ----------
const data = document.getElementById('bz-data');
if (data) void picture(JSON.parse(data.dataset.bazaar!));

async function picture(bazaar: BazaarPicture) {
  const save = document.getElementById('bz-save') as HTMLAnchorElement;
  const share = document.getElementById('bz-share') as HTMLButtonElement;
  const image = document.getElementById('bz-picture') as HTMLImageElement;
  await fontsReady();
  const canvas = document.createElement('canvas');
  drawBazaar(canvas, bazaar);
  save.href = image.src = canvas.toDataURL('image/jpeg', 0.92);
  image.hidden = false;
  save.addEventListener('click', () => count('share', {}));
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.92));
  canvas.width = canvas.height = 0; // gives the memory back
  if (!blob) return;
  const file = new File([blob], save.download, { type: blob.type });
  share.hidden = !navigator.canShare?.({ files: [file] });
  share.addEventListener('click', async () => {
    try {
      await navigator.share({ files: [file], text: `The ${bazaar.name} is on Halalpreneur: ${bazaar.link}` });
      count('share', {});
    } catch {} // the menu was closed
  });
}
