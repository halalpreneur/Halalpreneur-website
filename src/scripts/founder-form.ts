// Runs the founder form on the phone: the steps, the checks, the photos, saving and sending.
import { checkListing, clean, readPhone, stepOf, steps } from '../data/listing';
import { clearDraft, loadDraft, loadShots, newDraft, noShots, saveDraft, saveShots, type PhotoField } from './draft';
import { addressOf, paintLivePage } from './live-page';
import { shrinkPhoto } from './shrink-photo';

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = byId<HTMLFormElement>('listing');
const backButton = byId<HTMLButtonElement>('back');
const nextButton = byId<HTMLButtonElement>('next');
const problem = byId('problem');
const last = steps.length - 1;

const old = loadDraft();
let draft = old ?? newDraft();
let shots = noShots();
let step = 0;
let fixing = false; // the founder came from "Check and send" to change one step
let sending = false;

// ---------- Reading and saving the answers ----------

function readAnswers(): Record<string, string> {
  const answers: Record<string, string> = {};
  for (const [name, value] of new FormData(form)) {
    if (typeof value !== 'string' || !value || name.startsWith('cf-')) continue;
    answers[name] = answers[name] ? `${answers[name]}\n${value}` : value; // more than one tick: one on each line
  }
  return answers;
}

function save() {
  draft.answers = readAnswers();
  // The last try gave no answer, and now something is different: this is a new form for the server
  if (draft.tried) { draft.sendId = crypto.randomUUID(); draft.tried = false; }
  byId('saved').textContent = saveDraft(draft) ? 'Saved on this device' : 'This browser can’t save. Please finish now.';
}

function fillIn(answers: Record<string, string>) {
  for (const box of form.elements) {
    if (!(box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement || box instanceof HTMLSelectElement)) continue;
    const answer = answers[box.name];
    if (!box.name || answer === undefined) continue;
    if (box instanceof HTMLInputElement && /radio|checkbox/.test(box.type)) box.checked = answer.split('\n').includes(box.value);
    else box.value = answer;
  }
}

// ---------- Errors ----------

const questions = [...form.querySelectorAll<HTMLElement>('[data-q]')];
// "product2" has its own place. "photo2" is shown under "photos".
const placeOf = (field: string) =>
  questions.find((q) => q.dataset.q === field) ?? questions.find((q) => q.dataset.q === field.replace(/\d+$/, 's'));

function showError(place: HTMLElement, text = '') {
  const error = place.querySelector<HTMLElement>('.error')!;
  error.textContent = text;
  error.hidden = !text;
  place.classList.toggle('wrong', !!text);
  for (const box of place.querySelectorAll('input, textarea, select')) box.toggleAttribute('aria-invalid', !!text);
}

/** Shows what is wrong in one step and goes to the first problem. True = all good. */
function stepIsFine(errors: Record<string, string>): boolean {
  const here = Object.entries(errors).filter(([field]) => stepOf(field) === step);
  for (const q of questions.filter((q) => q.closest(`[data-step="${step}"]`))) showError(q);
  for (const [field, text] of here) showError(placeOf(field)!, text);
  const first = form.querySelector<HTMLElement>(`[data-step="${step}"] .wrong`);
  first?.scrollIntoView({ block: 'center' });
  first?.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true });
  return !here.length;
}

function say(text = '') {
  problem.textContent = text;
  problem.hidden = !text;
  if (text) problem.scrollIntoView({ block: 'center' });
}

// ---------- Moving between the steps ----------

function showStep(to: number, remember = true) {
  if (remember) history.pushState({ step: to, from: step }, ''); // so the Back button of the phone works too
  step = to;
  for (const s of form.querySelectorAll<HTMLElement>('[data-step]')) s.hidden = Number(s.dataset.step) !== step;
  byId('where').textContent = `Step ${step + 1} of ${steps.length}`;
  document.querySelectorAll('.matches svg').forEach((match, i) => {
    match.classList.toggle('done', i < step);
    match.classList.toggle('now', i === step);
  });
  backButton.hidden = step === 0;
  nextButton.textContent = step === last ? 'Send my listing' : fixing ? 'Done' : 'Next';
  form.classList.toggle('last', step === last);
  say();
  if (step === last) { fixing = false; showReview(); void askHumanCheck(); }
  draft.step = step;
  if (Object.keys(draft.answers).length) saveDraft(draft);
}

function goTo(to: number) {
  byId('again').hidden = true;
  showStep(to);
  scrollTo(0, 0);
  form.querySelector<HTMLElement>(`[data-step="${step}"] h2`)!.focus({ preventScroll: true });
}

const firstStep = Math.min(Math.max(Math.trunc(Number(draft.step)) || 0, 0), last);
addEventListener('popstate', (event) => {
  if (!form.isConnected || sending) return;
  showStep(event.state?.step ?? firstStep, false);
  scrollTo(0, 0);
});
backButton.addEventListener('click', () => {
  if (history.state?.step === step && history.state.from === step - 1) history.back();
  else goTo(step - 1);
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (sending) return;
  const { errors } = checkListing(readAnswers());
  if (!stepIsFine(errors)) return;
  if (step < last) return goTo(fixing ? last : step + 1);
  // On the last step every other step must be fine too
  if (Object.keys(errors).length) { showReview(); return say('Something is still missing. Tap “Change” next to it.'); }
  void send();
});

// ---------- While the founder types ----------

function paint() {
  const { listing } = checkListing(readAnswers());
  paintLivePage(listing, shots);

  for (const counter of form.querySelectorAll<HTMLElement>('[data-counter]')) {
    const box = counter.closest('[data-q]')!.querySelector<HTMLInputElement>('input, textarea')!;
    const length = clean(box.value, true).length;
    const most = Number(counter.dataset.counter);
    counter.textContent = length > most ? `${length} of ${most} letters: ${length - most} too many` : `${length} of ${most} letters`;
    counter.classList.toggle('over', length > most);
  }

  // The place for the next product opens when the one before has a name
  const written = (name: string) => !!byId<HTMLInputElement>(name)?.value.trim();
  for (let n = 2; byId(`product${n}`); n++) {
    form.querySelector<HTMLElement>(`[data-q="product${n}"]`)!.hidden = !written(`product${n - 1}`) && !written(`product${n}`) && !written(`price${n}`);
  }

  // Shows the number like we understood it, so a mistake is easy to see
  for (const name of ['whatsapp', 'orderTo']) {
    const box = byId<HTMLInputElement>(name);
    const number = name === 'orderTo' && !takesNumber() ? '' : readPhone(clean(box.value));
    const echo = form.querySelector<HTMLElement>(`[data-echo="${name}"]`)!;
    echo.hidden = !number;
    echo.textContent = number && `I read it as ${number.replace(/^(\+91)(\d{5})(\d{5})$/, '$1 $2 $3')}`;
  }
  const own = readPhone(clean(byId<HTMLInputElement>('whatsapp').value));
  byId('same-number').hidden = !takesNumber() || !own || !!byId<HTMLInputElement>('orderTo').value;
}

const orderBy = () => new FormData(form).get('orderBy');
const takesNumber = () => orderBy() === 'whatsapp' || orderBy() === 'phone';
const orderTexts: Record<string, [title: string, hint: string]> = {
  whatsapp: ['WhatsApp number for orders', 'Everyone can see this number. It can be a business number.'],
  phone: ['Phone number for orders', 'Everyone can see this number. It can be a business number.'],
  instagram: ['Your Instagram name', 'Example: @yourshop'],
  website: ['Link to your website or shop', 'Example: yourshop.com'],
  app: ['Link to your app', 'Open your app in the Play Store or App Store, tap Share, and copy the link.'],
};
let wasNumber = false;
function changeOrderQuestion() {
  const text = orderTexts[String(orderBy())];
  byId('order-to').hidden = !text;
  if (!text) return;
  const box = byId<HTMLInputElement>('orderTo');
  document.querySelector('[data-q="orderTo"] [data-title]')!.textContent = text[0];
  byId('orderTo-hint').textContent = text[1];
  box.inputMode = takesNumber() ? 'tel' : 'url';
  if (box.value && wasNumber !== takesNumber()) box.value = ''; // a number is no link
  wasNumber = takesNumber();
}

form.addEventListener('input', (event) => {
  const box = event.target as HTMLInputElement;
  if (box.type === 'file') return;
  if (box.name === 'orderBy') changeOrderQuestion();
  save();
  paint();
  // Something was wrong here? Take the message away as soon as it is right.
  const place = box.closest<HTMLElement>('.wrong');
  if (place) showError(place, checkListing(draft.answers).errors[place.dataset.q!]);
});
// Leaving a box with a wrong answer: say it now, not only at "Next"
form.addEventListener('change', (event) => {
  const box = event.target as HTMLInputElement;
  const place = box.closest<HTMLElement>('[data-q]');
  if (!place || box.type === 'file' || !box.value || /^(product|promises)/.test(place.dataset.q!)) return;
  showError(place, checkListing(readAnswers()).errors[place.dataset.q!]);
});
byId('same-number').addEventListener('click', () => {
  const box = byId<HTMLInputElement>('orderTo');
  box.value = byId<HTMLInputElement>('whatsapp').value;
  box.dispatchEvent(new Event('input', { bubbles: true }));
  box.focus();
});

// ---------- Photos ----------

let shrinking = 0;
for (const picker of form.querySelectorAll<HTMLElement>('[data-picker]')) {
  const field = picker.dataset.picker as PhotoField;
  const most = Number(picker.dataset.max);
  const input = picker.querySelector('input')!;
  const busy = picker.querySelector<HTMLElement>('[data-busy]')!;

  input.addEventListener('change', async () => {
    const files = [...(input.files ?? [])];
    input.value = ''; // so the same photo can be chosen again
    if (!files.length) return;
    const problems: string[] = [];
    const free = most - shots[field].length;
    if (files.length > free) problems.push(`You can add up to ${most}. I took the first ${free}.`);
    showError(picker);
    busy.hidden = false;
    input.disabled = true;
    shrinking++;
    for (const [i, file] of files.slice(0, free).entries()) {
      busy.textContent = files.length > 1 ? `Getting photo ${i + 1} ready…` : 'Getting your photo ready…';
      try {
        shots[field].push(await shrinkPhoto(file)); // one after the other, old phones have little memory
        paintPicker(picker);
      } catch (error) {
        problems.push((error as Error).message);
      }
    }
    shrinking--;
    busy.hidden = true;
    input.disabled = false;
    showError(picker, problems.join(' '));
    photosChanged(picker);
  });
}

function photosChanged(picker: HTMLElement) {
  paintPicker(picker);
  paint();
  save();
  void saveShots(shots).then((saved) => {
    if (!saved) byId('saved').textContent = 'Answers saved. Photos stay only while this page is open.';
  });
}

function paintPicker(picker: HTMLElement) {
  const field = picker.dataset.picker as PhotoField;
  const list = shots[field];
  const button = (text: string, name: string, action: () => void) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'text', textContent: text });
    b.setAttribute('aria-label', name);
    b.addEventListener('click', () => {
      action();
      showError(picker);
      photosChanged(picker);
      picker.querySelector<HTMLElement>('.shots button, .pick input')?.focus();
    });
    return b;
  };
  picker.querySelector('.shots')!.replaceChildren(...list.map((shot, i) => {
    const item = document.createElement('li');
    item.append(Object.assign(document.createElement('img'), { src: addressOf(shot.small), alt: `Photo ${i + 1}` }));
    if (i > 0) item.append(button('Make first', `Make photo ${i + 1} the first`, () => list.unshift(...list.splice(i, 1))));
    item.append(button('Remove', `Remove photo ${i + 1}`, () => list.splice(i, 1)));
    return item;
  }));
  picker.querySelector<HTMLElement>('.pick')!.hidden = list.length >= Number(picker.dataset.max);
}
const paintPickers = () => form.querySelectorAll<HTMLElement>('[data-picker]').forEach(paintPicker);

// ---------- Check and send ----------

function showReview() {
  const { errors, listing: b } = checkListing(readAnswers());
  byId('public-order').textContent = ['Your page', b.orderTo && `and ${b.orderTo}`].filter(Boolean).join(' ');
  byId('private-answers').textContent = [b.whatsapp, b.email, b.revenue && `income: ${b.revenue}`].filter(Boolean).join(', ') || 'your private answers';
  for (const place of form.querySelectorAll<HTMLElement>('[data-review]')) {
    const field = Object.keys(errors).find((name) => stepOf(name) === Number(place.dataset.review));
    place.textContent = field ? errors[field] : '';
  }
}
byId('review').addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLElement>('[data-go]');
  if (!button) return;
  fixing = true;
  goTo(Number(button.dataset.go));
  stepIsFine(checkListing(readAnswers()).errors); // shows at once what is wrong there
});

// The "I am human" check of Cloudflare. It comes only when MAS added the keys.
let humanToken = '';
let humanBox: string | undefined;
let asked = false;
async function askHumanCheck() {
  if (asked) return;
  asked = true;
  try {
    const { turnstile } = await (await fetch('/api/list')).json();
    if (!turnstile) return;
    await new Promise((done, fail) => {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onload = done;
      script.onerror = fail;
      document.head.append(script);
    });
    humanBox = (window as any).turnstile.render('#human', {
      sitekey: turnstile,
      callback: (token: string) => (humanToken = token),
      'expired-callback': () => (humanToken = ''),
    });
  } catch {
    asked = false; // no internet: try again at the next tap on Send
  }
}

async function send() {
  if (shrinking) return say('Your photos are not ready yet. Please wait a moment.');
  sending = true;
  nextButton.disabled = true;
  nextButton.textContent = 'Sending…';
  say();
  if (!asked) await askHumanCheck();

  const body = new FormData();
  const seconds = Math.round((Date.now() - draft.startedAt) / 1000);
  body.set('answers', JSON.stringify({ ...readAnswers(), sendId: draft.sendId, seconds }));
  body.set('human', humanToken);
  const add = (field: string, shot?: { big: Blob; small: Blob }) => {
    if (!shot) return;
    body.set(`${field}-big`, shot.big, 'big.jpg');
    body.set(`${field}-small`, shot.small, 'small.jpg');
  };
  add('founderPhoto', shots.founderPhoto[0]);
  add('logo', shots.logo[0]);
  shots.photos.forEach((shot, i) => add(`photo${i + 1}`, shot));

  let result: { ref?: string; photosMissing?: number; message?: string; errors?: Record<string, string>; again?: boolean } = {};
  try {
    const answer = await fetch('/api/list', { method: 'POST', body, signal: AbortSignal.timeout(120_000) });
    result = await answer.json();
  } catch {
    draft.tried = true;
    saveDraft(draft);
    result.message = navigator.onLine === false
      ? 'You have no internet now. Your answers are safe on this device. Tap Send again when you are back.'
      : 'It did not go through. Your answers are safe on this device. Please check your internet and tap Send again.';
  }

  if (result.ref) {
    const { listing } = checkListing(readAnswers());
    try {
      sessionStorage.setItem('hp-sent', JSON.stringify({ ref: result.ref, name: listing.name, category: listing.category, city: listing.city }));
    } catch {
      // Only the thank-you page uses this, and it can work without it.
    }
    await clearDraft();
    location.assign(`/list/thanks?ref=${result.ref}${result.photosMissing ? `&missing=${result.photosMissing}` : ''}`);
    return;
  }

  sending = false;
  nextButton.disabled = false;
  nextButton.textContent = 'Send my listing';
  if (result.again && humanBox) { humanToken = ''; (window as any).turnstile.reset(humanBox); }
  if (result.errors) {
    // The server found something the phone did not
    for (const [field, text] of Object.entries(result.errors)) {
      const place = placeOf(field);
      if (place) showError(place, text);
      const row = form.querySelector<HTMLElement>(`[data-review="${stepOf(field)}"]`);
      if (row) row.textContent = text;
    }
    return say('Something needs a fix. Tap “Change” next to it.');
  }
  say(result.message || 'It did not go through. Your answers are safe on this device. Please try again in a few minutes.');
}

// ---------- The live page on a phone, and "Delete my answers" ----------

const look = byId<HTMLDialogElement>('look');
for (const button of document.querySelectorAll('[data-look]')) {
  button.addEventListener('click', () => {
    byId('look-inside').append(byId('live')); // the same live page moves here and back
    look.showModal();
    look.scrollTo(0, 0);
  });
}
look.addEventListener('close', () => byId('live-side').append(byId('live')));

const clear = byId<HTMLDialogElement>('clear');
for (const button of document.querySelectorAll('[data-ask-clear]')) button.addEventListener('click', () => clear.showModal());
byId('clear-yes').addEventListener('click', async () => {
  await clearDraft();
  form.reset();
  draft = newDraft();
  shots = noShots();
  fixing = false;
  byId('again').hidden = true;
  byId('saved').textContent = '';
  for (const q of questions) showError(q);
  paintPickers();
  changeOrderQuestion();
  paint();
  goTo(0);
});

// ---------- Start ----------

// Back from the thank-you page: some phones show the old, sent form again. Open it fresh.
addEventListener('pageshow', (event) => {
  if (event.persisted && sending) location.reload();
});

fillIn(draft.answers);
wasNumber = takesNumber();
changeOrderQuestion();
showStep(firstStep, false);
paint();
byId('again').hidden = !Object.keys(draft.answers).length;
void loadShots().then((saved) => {
  // Photos chosen in the first moment stay in front of the saved ones
  for (const field of Object.keys(shots) as PhotoField[]) if (!shots[field].length) shots[field] = saved[field];
  paintPickers();
  paint();
});
