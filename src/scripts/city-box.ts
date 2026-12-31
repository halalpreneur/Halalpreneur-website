// The City box: it suggests cities while you type, understands old names and small mistakes,
// and still takes a place that is not in our list.
import { bigCities, cityName, isTown, otherNames, stateFor, towns } from '../data/india';
import { mistakes, sound } from '../data/spelling';

/** The city stays on this phone, so nobody has to choose it twice. We never get it from here. */
export function savedCity(): string {
  try { return localStorage.getItem('city') ?? ''; } catch { return ''; }
}
export function saveCity(city: string) {
  try { localStorage.setItem('city', city); } catch {}
}

const big = new Set(bigCities);
const sounds = towns.map((t) => ({ name: t.name, sound: sound(t.name.toLowerCase()) }));

/** Up to 6 cities for these letters. */
function suggest(typed: string): string[] {
  const text = typed.trim().toLowerCase();
  const starts = towns.filter((t) => t.name.toLowerCase().startsWith(text)).map((t) => t.name).sort((a, b) => Number(big.has(b)) - Number(big.has(a)));
  const old = otherNames.filter(([name]) => name.startsWith(text)).map(([, name]) => name); // "bang" for Bangalore
  const found = [...new Set([...starts, ...old])];
  if (!found.length && text.length > 3) {
    const mine = sound(text);
    for (const most of [0, 1, 2]) {
      if (most === 2 && mine.length < 7) break;
      found.push(...sounds.filter((t) => mistakes(mine, t.sound, most) === most).map((t) => t.name));
      if (found.length) break;
    }
  }
  return found.slice(0, 6);
}

/** "hydrabad" becomes Hyderabad, when only one city is that near. Every other place stays as it is typed. */
function repair(typed: string): string {
  const city = typed.trim() && cityName(typed);
  if (!city || isTown(city)) return city;
  const mine = sound(city.toLowerCase());
  const near = [0, 1].map((most) => sounds.filter((t) => mistakes(mine, t.sound, most) === most));
  if (near[0].length) return near[0][0].name;
  return mine.length > 6 && near[1].length === 1 ? near[1][0].name : city;
}

/** Turns a normal box into the City box. "changed" runs when a city is chosen or the box is left. */
export function cityBox(input: HTMLInputElement, changed: (city: string) => void, all = '') {
  const list = document.createElement('ul');
  list.className = 'cities';
  list.id = `${input.id}-list`;
  list.hidden = true;
  // What a screen reader needs to know. We write real attributes, because older browsers do not know
  // short ways like "input.role = …" and say nothing then.
  const say = (element: Element, about: Record<string, string>) => { for (const [name, text] of Object.entries(about)) element.setAttribute(name, text); };
  say(list, { role: 'listbox', 'aria-label': 'Cities' });
  say(input, { role: 'combobox', autocomplete: 'off', 'aria-autocomplete': 'list', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-controls': list.id });
  // A hidden line that is read aloud: how many cities there are, and which one was taken
  const news = document.createElement('span');
  news.className = 'vh';
  say(news, { role: 'status' });
  input.after(list, news);
  let on = -1; // the line that the arrow keys are on
  let last = input.value;

  const lines = () => [...list.children] as HTMLElement[];
  const mark = (n: number) => {
    on = n;
    lines().forEach((line, i) => (line.setAttribute('aria-selected', String(i === n))));
    if (n < 0) input.removeAttribute('aria-activedescendant');
    else {
      input.setAttribute('aria-activedescendant', lines()[n].id);
      lines()[n].scrollIntoView({ block: 'nearest' });
    }
  };
  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    mark(-1);
  };
  const open = (names: string[]) => {
    list.replaceChildren(...names.map((name, i) => {
      const line = document.createElement('li');
      line.setAttribute('role', 'option');
      line.id = `${list.id}-${i}`;
      line.dataset.city = name;
      line.textContent = name || all;
      const state = stateFor(name);
      if (state && state !== name) {
        // The hidden comma is for screen readers. Without it they say “IndoreMadhya Pradesh”
        line.append(Object.assign(document.createElement('span'), { className: 'vh', textContent: ', ' }), Object.assign(document.createElement('small'), { textContent: state }));
      }
      return line;
    }));
    list.hidden = !names.length;
    input.setAttribute('aria-expanded', String(names.length > 0));
    news.textContent = names.length ? `${names.length} ${names.length === 1 ? 'city' : 'cities'}. Use the arrow keys to choose.` : input.value.trim() ? 'This city is not in the list. You can still use it.' : '';
    mark(-1);
  };
  const take = (city: string) => {
    input.value = city;
    close();
    if (city === last) return;
    last = city;
    news.textContent = `City: ${city || all || 'empty'}`;
    changed(city);
  };
  const tidy = () => take(repair(input.value));
  const start = () => open(all ? ['', ...bigCities.slice(0, 7)] : []);

  input.addEventListener('focus', () => { input.select(); start(); });
  input.addEventListener('click', () => list.hidden && start());
  input.addEventListener('input', () => (input.value.trim() ? open(suggest(input.value)) : start()));
  input.addEventListener('blur', tidy);
  // "pointerdown" comes before "blur", and we stop it: so the box is not left before the tap arrives
  list.addEventListener('pointerdown', (event) => event.preventDefault());
  list.addEventListener('mousedown', (event) => event.preventDefault());
  list.addEventListener('click', (event) => {
    event.preventDefault(); // inside a label, a tap on a city would also tap the box and open the list again
    const line = (event.target as HTMLElement).closest<HTMLElement>('li');
    if (!line) return;
    take(line.dataset.city!);
    input.blur(); // closes the keyboard
  });
  input.addEventListener('keydown', (event) => {
    const count = lines().length;
    if (event.key === 'Escape' && !list.hidden) { event.preventDefault(); close(); }
    else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && count) {
      event.preventDefault();
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      mark((on + (event.key === 'ArrowDown' ? 1 : on < 0 ? 0 : -1) + count) % count);
    } else if (event.key === 'Enter') {
      // Enter takes the marked line. "indo" + Enter takes the first one, Indore.
      const line = lines()[on] ?? (!list.hidden && input.value.trim() && !isTown(cityName(input.value)) ? lines()[0] : undefined);
      if (line) take(line.dataset.city!);
      else tidy();
    }
  });
  return { set: (city: string) => { input.value = last = city; } };
}
