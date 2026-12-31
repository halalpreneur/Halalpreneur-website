// The big photos. One finger: next photo, or move around in a zoomed one. Two fingers, or two taps: zoom.
const dialog = document.getElementById('viewer') as HTMLDialogElement;
const stage = dialog.querySelector<HTMLElement>('.stage')!;
const track = dialog.querySelector<HTMLElement>('.track')!;
const words = dialog.querySelector('p')!;
const zoomButton = dialog.querySelector<HTMLElement>('[data-zoom]')!;
const arrows = [...dialog.querySelectorAll<HTMLButtonElement>('[data-go]')];
const links = [...document.querySelectorAll<HTMLAnchorElement>('a[data-big]')];
const most = 4; // the biggest zoom

const photos = links.map((link) => Object.assign(document.createElement('img'), { alt: link.dataset.big!, draggable: false }));
track.append(...photos);

let at = 0; // which photo
let zoom = 1;
let x = 0, y = 0; // how far the zoomed photo is moved
let pull = 0; // how far a finger has pulled to the next photo

function paint(smooth = true) {
  track.style.transition = photos[at].style.transition = smooth ? '' : 'none';
  track.style.transform = `translateX(calc(${-100 * at}% + ${pull}px))`;
  photos[at].style.transform = zoom > 1 ? `translate(${x}px,${y}px) scale(${zoom})` : '';
}
/** Zooms so that the place under the finger stays under the finger. px, py = from the middle of the screen. */
function zoomTo(to: number, px = 0, py = 0, smooth = true) {
  const next = Math.min(Math.max(to, 1), most);
  x = px - ((px - x) * next) / zoom;
  y = py - ((py - y) * next) / zoom;
  zoom = next;
  keepInside();
  zoomButton.setAttribute('aria-pressed', String(zoom > 1));
  paint(smooth);
}
/** The edge of the photo never comes further than the edge of the screen. */
function keepInside() {
  const { naturalWidth: w, naturalHeight: h } = photos[at];
  const fit = w ? Math.min(stage.clientWidth / w, stage.clientHeight / h) : 1;
  const free = (side: number, screen: number) => Math.max(0, (side * fit * zoom - screen) / 2);
  const [mx, my] = [free(w, stage.clientWidth), free(h, stage.clientHeight)];
  x = Math.min(Math.max(x, -mx), mx);
  y = Math.min(Math.max(y, -my), my);
}
function show(to: number, smooth = true) {
  zoomTo(1, 0, 0, smooth);
  photos[at].style.transform = '';
  at = Math.min(Math.max(to, 0), photos.length - 1);
  pull = 0;
  // Only this photo and its neighbours are loaded, to save the data of the visitor
  for (const i of [at, at + 1, at - 1]) if (photos[i] && !photos[i].src) photos[i].src = links[i].href;
  photos.forEach((photo, i) => photo.toggleAttribute('inert', i !== at));
  words.textContent = `${at + 1} of ${photos.length}: ${links[at].dataset.big}`;
  // Not "disabled": a button that is disabled loses the keyboard, and then the arrow keys stop too
  arrows[0].setAttribute('aria-disabled', String(at === 0));
  arrows[1].setAttribute('aria-disabled', String(at === photos.length - 1));
  paint(smooth);
}

links.forEach((link, i) => link.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return; // they want a new tab
  event.preventDefault();
  for (const arrow of arrows) arrow.hidden = photos.length < 2;
  dialog.showModal();
  show(i, false);
}));
for (const arrow of arrows) arrow.addEventListener('click', () => show(at + Number(arrow.dataset.go)));
zoomButton.addEventListener('click', () => zoomTo(zoom > 1 ? 1 : 2.5));
dialog.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight') show(at + 1);
  else if (event.key === 'ArrowLeft') show(at - 1);
  else if (event.key === '+' || event.key === '=') zoomTo(zoom * 1.5);
  else if (event.key === '-') zoomTo(zoom / 1.5);
});

// ---------- Fingers and mouse ----------
const fingers = new Map<number, { x: number; y: number }>();
let moved = 0; // how far since the finger came down
let lastTap = { time: 0, x: 0, y: 0 };
let pinched = false;

/** The middle of all fingers, and how far two of them are apart. */
function hand() {
  const all = [...fingers.values()];
  const { left, top, width, height } = stage.getBoundingClientRect();
  const middle = (key: 'x' | 'y') => all.reduce((sum, f) => sum + f[key], 0) / all.length;
  return { x: middle('x') - left - width / 2, y: middle('y') - top - height / 2, wide: all[1] ? Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y) : 0 };
}
stage.addEventListener('pointerdown', (event) => {
  if (event.button || fingers.size > 1) return;
  if (!fingers.size) { moved = 0; pinched = false; }
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (fingers.size > 1) { pinched = true; pull = 0; }
  stage.setPointerCapture(event.pointerId);
});
stage.addEventListener('pointermove', (event) => {
  if (!fingers.has(event.pointerId)) return;
  const before = hand();
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  const now = hand();
  const [dx, dy] = [now.x - before.x, now.y - before.y];
  moved += Math.hypot(dx, dy);
  if (zoom > 1 || pinched) { x += dx; y += dy; }
  else pull += (at === 0 && pull + dx > 0) || (at === photos.length - 1 && pull + dx < 0) ? dx / 3 : dx; // harder at the ends
  if (before.wide && now.wide) return zoomTo((zoom * now.wide) / before.wide, now.x, now.y, false);
  if (zoom > 1) keepInside();
  paint(false);
});
function up(event: PointerEvent) {
  if (!fingers.delete(event.pointerId) || fingers.size) return;
  if (pinched) return paint();
  if (event.type === 'pointerup' && moved < 10) {
    const again = event.timeStamp - lastTap.time < 350 && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 40;
    lastTap = { time: again ? 0 : event.timeStamp, x: event.clientX, y: event.clientY };
    if (again) {
      const { left, top, width, height } = stage.getBoundingClientRect();
      return zoomTo(zoom > 1 ? 1 : 2.5, event.clientX - left - width / 2, event.clientY - top - height / 2);
    }
  }
  if (zoom > 1) return;
  show(Math.abs(pull) > Math.min(90, stage.clientWidth / 5) ? at - Math.sign(pull) : at);
}
stage.addEventListener('pointerup', up);
stage.addEventListener('pointercancel', up);
addEventListener('resize', () => dialog.open && zoomTo(1, 0, 0, false)); // the phone was turned
