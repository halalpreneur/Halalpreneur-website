// Fills the live preview of the founder's page. Uses textContent everywhere:
// it shows exactly what was typed, so nobody can put code into the page.
import type { Listing } from '../data/listing';
import type { OrderWay } from '../data/businesses';
import { labelColour } from '../data/categories';
import { buyingFacts } from '../data/listing';
import { orderButton, productButton } from '../data/order';
import type { Shots } from './draft';
import type { Shot } from './shrink-photo';

const page = document.getElementById('live')!;
const find = <T extends HTMLElement>(what: string) => page.querySelector<T>(what)!;

// One address for each photo, so we do not make a new one at every letter
const addresses = new WeakMap<Blob, string>();
export function addressOf(blob: Blob): string {
  if (!addresses.has(blob)) addresses.set(blob, URL.createObjectURL(blob));
  return addresses.get(blob)!;
}

function show(name: string, text: string) {
  const place = find(`[data-show="${name}"]`);
  place.textContent = text;
  place.hidden = !text;
}
function photo(what: string, shot?: Shot) {
  const img = find<HTMLImageElement>(what);
  img.hidden = !shot;
  if (shot) img.src = addressOf(shot.big);
  else img.removeAttribute('src');
}
function make(tag: string, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}

/** "slots" = the place in the form of each product, to find its photo. */
export function paintLivePage(b: Listing, shots: Shots, slots: number[]) {
  const first = b.founder.split(' ')[0] || 'you';
  show('city', b.city || 'Your city');
  show('since', b.since ? `since ${b.since}` : 'new');
  show('proof', b.proof);
  show('name', b.name || 'Your business');
  show('line', `${b.line || 'What you sell, in one line'}. By ${b.founder || 'your name'}.`.replace('..', '.'));
  show('sells', b.sellsIn === 'my city' ? `in ${b.city || 'your city'}` : b.sellsIn || '…');
  show('stage', b.stage || '…');
  show('offer', b.offer);
  const button = find('[data-show="order"]');
  show('order', b.orderBy ? orderButton({ ...b, orderBy: b.orderBy as OrderWay }).label : 'Your order button');
  button.className = `btn full ${b.orderBy && b.orderBy !== 'whatsapp' ? 'ink' : 'wa'}`;
  show('sellsTitle', `What ${first} ${first === 'you' ? 'sell' : 'sells'}`);
  show('about', b.about);
  const facts = [...buyingFacts.map((f) => [f.title, b[f.key]]), ['Good to know', b.howToOrder]].filter(([, text]) => text);
  find('[data-facts]').replaceChildren(...facts.map(([title, text]) => {
    const row = make('div');
    row.append(make('dt', title), make('dd', text, 'lines'));
    return row;
  }));
  show('whyTitle', b.why ? `Why ${first} started` : '');
  show('why', b.why);
  show('lookingFor', b.lookingFor.length ? `Looking for: ${b.lookingFor.join(', ')}` : '');

  // The label: the colour comes from the name. Shape and drawing come from the category, until there is a photo
  const category = b.category || 'Other';
  const main = shots.photos[0];
  for (const art of page.querySelectorAll<HTMLElement>('[data-art]')) {
    art.hidden = art.dataset.art !== category || !!main;
    if (art.dataset.art !== category) continue;
    find('[data-label]').className = `lab ${labelColour(b.name || 'Your business')}`;
    find('[data-window]').className = `win ${art.dataset.shape} ${main ? '' : 'obj'}`;
  }
  photo('[data-main-photo]', main);
  photo('[data-logo]', shots.logo[0]);
  photo('[data-founder-photo]', shots.founderPhoto[0]);
  find('[data-photos]').replaceChildren(
    ...shots.photos.slice(1).map((shot) => Object.assign(document.createElement('img'), { src: addressOf(shot.small), alt: '' })),
  );

  find('[data-products]').replaceChildren(
    ...b.products.map((p, i) => {
      const row = make('li');
      const shot = shots[`productPhoto${slots[i]}`]?.[0];
      if (shot) row.append(Object.assign(make('img', '', 'shot'), { src: addressOf(shot.small), alt: '' }));
      else row.classList.add('no-shot');
      const words = make('p');
      words.append(make('span', p.name || '…'), make('b', p.price || '…'));
      row.append(words);
      if (b.orderBy) row.append(make('span', productButton({ ...b, orderBy: b.orderBy as OrderWay }, p).label, `btn ${b.orderBy === 'whatsapp' ? 'wa' : 'ink'}`));
      return row;
    }),
  );
  find('[data-links]').replaceChildren(
    ...b.links.map((link) => {
      const item = make('li');
      item.append(make('span', link.name, 'btn line'));
      return item;
    }),
  );
  find('[data-story]').hidden = !b.why && !b.lookingFor.length && !b.links.length && !shots.founderPhoto.length;
}
