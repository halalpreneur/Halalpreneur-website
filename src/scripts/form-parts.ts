// The parts that the founder form and the page "Add more" share: answers, errors, counters and photos.
import { clean } from '../data/listing';
import type { PhotoField, Shots } from './draft';
import { addressOf } from './live-page-photos';
import { brighten, shrinkPhoto } from './shrink-photo';

// ---------- Answers ----------

export function readAnswers(form: HTMLFormElement): Record<string, string> {
  const answers: Record<string, string> = {};
  for (const [name, value] of new FormData(form)) {
    if (typeof value !== 'string' || !value || name.startsWith('cf-')) continue;
    answers[name] = answers[name] ? `${answers[name]}\n${value}` : value; // more than one tick: one on each line
  }
  return answers;
}

export function fillIn(form: HTMLFormElement, answers: Record<string, string>) {
  for (const box of form.elements) {
    if (!(box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement || box instanceof HTMLSelectElement)) continue;
    const answer = answers[box.name];
    if (!box.name || answer === undefined) continue;
    if (box instanceof HTMLInputElement && /radio|checkbox/.test(box.type)) box.checked = answer.split('\n').includes(box.value);
    else box.value = answer;
  }
}

// ---------- Errors ----------

export function errorPlaces(form: HTMLFormElement) {
  const questions = [...form.querySelectorAll<HTMLElement>('[data-q]')];
  // "product2" has its own place. "photo2" is shown under "photos".
  const placeOf = (field: string) =>
    questions.find((q) => q.dataset.q === field) ?? questions.find((q) => q.dataset.q === field.replace(/\d+$/, 's'));
  return { questions, placeOf };
}

export function showError(place: HTMLElement, text = '') {
  const error = place.querySelector<HTMLElement>('.error')!;
  error.textContent = text;
  error.hidden = !text;
  place.classList.toggle('wrong', !!text);
  for (const box of place.querySelectorAll('input, textarea, select')) box.toggleAttribute('aria-invalid', !!text);
}

/** Goes to the first thing that is wrong inside "place". */
export function toFirstError(place: ParentNode) {
  const first = place.querySelector<HTMLElement>('.wrong');
  first?.scrollIntoView({ block: 'center' });
  first?.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true });
}

// ---------- While the founder types ----------

export function paintBoxes(form: HTMLFormElement) {
  for (const counter of form.querySelectorAll<HTMLElement>('[data-counter]')) {
    const box = counter.closest('[data-q]')!.querySelector<HTMLInputElement>('input, textarea')!;
    const length = clean(box.value, true).length;
    const most = Number(counter.dataset.counter);
    counter.textContent = length > most ? `${length} of ${most} letters: ${length - most} too many` : `${length} of ${most} letters`;
    counter.classList.toggle('over', length > most);
  }
  // The place for product 3 opens when product 2 has a name
  const box = (name: string) => form.querySelector<HTMLInputElement>(`[name="${name}"]`);
  const written = (name: string) => !!box(name)?.value.trim();
  for (let n = 1; box(`product${n}`); n++) {
    form.querySelector<HTMLElement>(`[data-q="productPhoto${n}"]`)!.hidden = !written(`product${n}`);
    if (n > 2) form.querySelector<HTMLElement>(`[data-q="product${n}"]`)!.hidden = !written(`product${n - 1}`) && !written(`product${n}`) && !written(`price${n}`);
  }
}

// ---------- Photos ----------

/** Makes every "Add a photo" button work. "changed" runs after every change. */
export function photoPickers(form: HTMLFormElement, getShots: () => Shots, changed: () => void) {
  const pickers = [...form.querySelectorAll<HTMLElement>('[data-picker]')];
  let working = 0;

  function paintOne(picker: HTMLElement) {
    const field = picker.dataset.picker as PhotoField;
    const list = getShots()[field];
    const button = (text: string, name: string, action: () => void | Promise<void>) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'text', textContent: text });
      b.setAttribute('aria-label', name);
      b.addEventListener('click', async () => {
        b.disabled = true;
        const at = [...picker.querySelectorAll('.shots button')].indexOf(b);
        working++;
        try { await action(); } finally { working--; }
        showError(picker);
        paintOne(picker);
        changed();
        const buttons = picker.querySelectorAll<HTMLElement>('.shots button');
        (buttons[Math.min(at, buttons.length - 1)] ?? picker.querySelector<HTMLElement>('.pick input'))?.focus();
      });
      return b;
    };
    picker.querySelector('.shots')!.replaceChildren(...list.map((shot, i) => {
      const item = document.createElement('li');
      item.append(Object.assign(document.createElement('img'), { src: addressOf(shot.small), alt: `Photo ${i + 1}` }));
      if (field !== 'logo') {
        if (shot.before) item.append(button('Undo brighter', `Undo brighter: photo ${i + 1}`, () => { list[i] = { ...shot.before!, light: shot.light }; }));
        else if (shot.light < 150) {
          if (shot.light < 85) item.append(Object.assign(document.createElement('p'), { className: 'dark-photo', textContent: 'This photo looks dark.' }));
          item.append(button('Make it brighter', `Make it brighter: photo ${i + 1}`, async () => { list[i] = await brighten(shot); }));
        }
      }
      if (i > 0) item.append(button('Make first', `Make photo ${i + 1} the first`, () => { list.unshift(...list.splice(i, 1)); }));
      item.append(button('Remove', `Remove photo ${i + 1}`, () => { list.splice(i, 1); }));
      return item;
    }));
    picker.querySelector<HTMLElement>('.pick')!.hidden = list.length >= Number(picker.dataset.max);
  }

  for (const picker of pickers) {
    const field = picker.dataset.picker as PhotoField;
    const most = Number(picker.dataset.max);
    const input = picker.querySelector('input')!;
    const busy = picker.querySelector<HTMLElement>('[data-busy]')!;
    input.addEventListener('change', async () => {
      const files = [...(input.files ?? [])];
      input.value = ''; // so the same photo can be chosen again
      if (!files.length) return;
      const problems: string[] = [];
      const free = most - getShots()[field].length;
      if (files.length > free) problems.push(`You can add up to ${most}. We took the first ${free}.`);
      showError(picker);
      busy.hidden = false;
      input.disabled = true;
      working++;
      for (const [i, file] of files.slice(0, free).entries()) {
        busy.textContent = files.length > 1 ? `Getting photo ${i + 1} ready…` : 'Getting your photo ready…';
        try {
          getShots()[field].push(await shrinkPhoto(file)); // one after the other, old phones have little memory
          paintOne(picker);
        } catch (error) {
          problems.push((error as Error).message);
        }
      }
      working--;
      busy.hidden = true;
      input.disabled = false;
      showError(picker, problems.join(' '));
      paintOne(picker);
      changed();
    });
  }
  return { paint: () => pickers.forEach(paintOne), working: () => working > 0 };
}

/** Puts all photos into what we send. "slots" = the places of the products in the form. */
export function addPhotos(body: FormData, shots: Shots, slots: number[]) {
  const add = (field: string, shot?: { big: Blob; small: Blob }) => {
    if (!shot) return;
    body.set(`${field}-big`, shot.big, 'big.jpg');
    body.set(`${field}-small`, shot.small, 'small.jpg');
  };
  add('founderPhoto', shots.founderPhoto[0]);
  add('logo', shots.logo[0]);
  shots.photos.forEach((shot, i) => add(`photo${i + 1}`, shot));
  for (const n of slots) add(`productPhoto${n}`, shots[`productPhoto${n}`][0]);
}
