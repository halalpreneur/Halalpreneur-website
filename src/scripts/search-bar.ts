// Makes the search bar work, on Home and on Explore. The thinking is in src/data/search.ts
import { makeSearch, type Findable, type Found, type Link } from '../data/search';
import { cityBox } from './city-box';

export type Result = ReturnType<ReturnType<typeof makeSearch>>;

/** The city stays on this phone, so nobody has to choose it twice. We never get it from here. */
function savedCity(): string {
  try { return localStorage.getItem('city') ?? ''; } catch { return ''; }
}
function saveCity(city: string) {
  try { localStorage.setItem('city', city); } catch {}
}

/** "labels" = all business labels of this page. "changed" runs after every letter, and when a city is chosen. */
export function searchBar(labels: HTMLElement[], changed: (result: Result) => void) {
  const form = document.getElementById('find') as HTMLFormElement;
  const text = document.getElementById('find-text') as HTMLInputElement;
  const city = document.getElementById('find-city') as HTMLInputElement;
  const bySlug = new Map(labels.map((label) => [(JSON.parse(label.dataset.find!) as Findable).slug, label]));
  const search = makeSearch(labels.map((label) => JSON.parse(label.dataset.find!)), JSON.parse(form.dataset.links!) as Link[]);

  const ask = (category = '') => search({ text: text.value, city: city.value, category });
  const run = () => changed(ask());
  const box = cityBox(city, (name) => { saveCity(name); run(); }, 'All of India');
  /** "cake in kota": Kota moves into the City box, as soon as you are done typing. */
  const tidy = () => {
    const result = ask();
    if (!result.cityFromWords) return;
    text.value = result.words;
    box.set(result.city);
    saveCity(result.city);
  };
  text.addEventListener('input', run);
  form.addEventListener('submit', tidy); // runs before the page changes

  return {
    form, text, city, search, ask, tidy,
    /** Fills the bar when the page opens. "asked" = the address of the page. */
    start(asked: URLSearchParams) {
      text.value = asked.get('q') ?? text.value;
      box.set(asked.get('city') ?? savedCity());
      if (asked.get('city')) saveCity(city.value);
      tidy();
    },
    allCities() {
      box.set('');
      saveCity('');
    },
    /** The label of a result, with the reason printed on it. */
    label({ item, why }: Found) {
      const label = bySlug.get(item.slug)!;
      label.querySelector('.why')!.textContent = why;
      return label;
    },
  };
}

/** One sentence about the result, like "1 in Indore, and 2 more that reach you there." */
export function inWords({ near, reach, close, city }: Result): string {
  const all = near.length + reach.length;
  if (!city && all) return all === 1 ? 'One founder has this.' : `${all} founders have this.`;
  if (near.length && reach.length) return `${near.length} in ${city}, and ${reach.length} more you can order from.`;
  if (near.length) return near.length === 1 ? `One founder in ${city} has this.` : `${near.length} founders in ${city} have this.`;
  if (reach.length) return `Nobody in ${city} yet, but you can order from ${reach.length === 1 ? 'this one' : `these ${reach.length}`}.`;
  const where = city ? ` in ${city}` : '';
  return close.length ? `Nobody has exactly this${where} yet. ${close.length === 1 ? 'One comes' : `${close.length} come`} close.` : `Nobody has this${where} yet. Tell us, and we look for a founder.`;
}
