// Runs the founder form on the phone: the steps, the checks, the photos, saving and sending.
import { humanCheck } from './human-check';
import { cityName, stateFor } from '../data/india';
import { checkListing, clean, lastStep as last, photoNeeded, readPhone, stepOf, steps } from '../data/listing';
import { cityBox } from './city-box';
import { clearDraft, loadDraft, loadShots, newDraft, noShots, saveDraft, saveShots, type PhotoField } from './draft';
import { addPhotos, errorPlaces, fillIn, paintBoxes, photoPickers, readAnswers as read, showError, toFirstError } from './form-parts';
import { paintLivePage } from './live-page';

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = byId<HTMLFormElement>('listing');
const backButton = byId<HTMLButtonElement>('back');
const nextButton = byId<HTMLButtonElement>('next');
const problem = byId('problem');

const old = loadDraft();
let draft = old ?? newDraft();
let shots = noShots();
let step = 0;
let fixing = false; // the founder came from "Check and send" to change one step
let sending = false;

// ---------- Reading and saving the answers ----------

const readAnswers = () => read(form);

/** What is wrong now, the photo too. */
function check() {
  const checked = checkListing(readAnswers());
  if (!shots.photos.length) checked.errors.photos = photoNeeded;
  return checked;
}

function save() {
  draft.answers = readAnswers();
  // The last try gave no answer, and now something is different: this is a new form for the server
  if (draft.tried) { draft.sendId = crypto.randomUUID(); draft.tried = false; }
  byId('saved').textContent = saveDraft(draft) ? 'Saved on this device' : 'This browser can’t save. Please finish now.';
}

// ---------- Errors ----------

const { questions, placeOf } = errorPlaces(form);

/** Shows what is wrong in one step and goes to the first problem. True = all good. */
function stepIsFine(errors: Record<string, string>): boolean {
  const here = Object.entries(errors).filter(([field]) => stepOf(field) === step);
  for (const q of questions.filter((q) => q.closest(`[data-step="${step}"]`))) showError(q);
  for (const [field, text] of here) showError(placeOf(field)!, text);
  if (errors.region) byId('region-box').hidden = false;
  toFirstError(form.querySelector(`[data-step="${step}"]`)!);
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
  const extra = step > last; // one of the steps that nobody needs
  byId('where').textContent = extra ? 'Extra, if you like' : `Step ${step + 1} of ${last + 1}`;
  document.querySelectorAll('.matches svg').forEach((match, i) => {
    match.classList.toggle('done', i < step);
    match.classList.toggle('now', i === step);
  });
  backButton.hidden = step === 0;
  nextButton.textContent = step === last ? 'Send my listing' : fixing || extra ? 'Done' : 'Next';
  form.classList.toggle('last', step === last);
  say();
  if (step === last) { fixing = false; showReview(); void human.ask(); }
  if (extra) byId('first-name').textContent = byId<HTMLInputElement>('product1').value || 'Your first product';
  draft.step = step;
  if (Object.keys(draft.answers).length) saveDraft(draft);
}

function goTo(to: number) {
  byId('again').hidden = true;
  showStep(to);
  scrollTo(0, 0);
  form.querySelector<HTMLElement>(`[data-step="${step}"] h2`)!.focus({ preventScroll: true });
}

const firstStep = Math.min(Math.max(Math.trunc(Number(draft.step)) || 0, 0), steps.length - 1);
addEventListener('popstate', (event) => {
  if (!form.isConnected || sending) return;
  showStep(event.state?.step ?? firstStep, false);
  scrollTo(0, 0);
});
backButton.addEventListener('click', () => {
  const to = step > last ? last : step - 1;
  if (history.state?.step === step && history.state.from === to) history.back();
  else goTo(to);
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (sending) return;
  const { errors } = check();
  if (!stepIsFine(errors)) return;
  if (step !== last) return goTo(fixing || step > last ? last : step + 1);
  // On the last step every other step must be fine too
  if (Object.keys(errors).length) { showReview(); return say('Something is still missing. Tap “Change” next to it.'); }
  void send();
});

// ---------- While the founder types ----------

function paint() {
  const { listing, slots } = checkListing(readAnswers());
  paintLivePage(listing, shots, slots);

  paintBoxes(form);
  paintCity();

  // Shows the number like we understood it, so a mistake is easy to see
  for (const name of ['whatsapp', 'orderTo']) {
    const box = byId<HTMLInputElement>(name);
    const number = name === 'orderTo' && !takesNumber() ? '' : readPhone(clean(box.value));
    const echo = form.querySelector<HTMLElement>(`[data-echo="${name}"]`)!;
    echo.hidden = !number;
    echo.textContent = number && `We read it as ${number.replace(/^(\+91)(\d{5})(\d{5})$/, '$1 $2 $3')}`;
  }
  // Orders on WhatsApp: that number is enough for me too, if the founder wants no other one
  const same = orderBy() === 'whatsapp' && !ownNumber && !byId<HTMLInputElement>('whatsapp').value;
  byId('same-for-me').hidden = !same;
  byId('my-number').hidden = same;
}

// We know the state of most Indian cities. Only for other places we ask.
let ownRegion = false; // the founder tapped "Change the state"
function paintCity() {
  const city = clean(byId<HTMLInputElement>('city').value);
  const region = byId<HTMLInputElement>('region');
  const state = stateFor(cityName(city));
  const echo = form.querySelector<HTMLElement>('[data-echo="city"]')!;
  const ask = !!city && (!state || ownRegion || !!region.value);
  echo.hidden = !city || ask;
  echo.textContent = `${cityName(city)}, ${state}`;
  byId('other-region').hidden = echo.hidden;
  // Not while the letters come: "Hyd" has no state yet
  if (ask && document.activeElement !== byId('city')) byId('region-box').hidden = false;
  if (!ask) byId('region-box').hidden = true;
}
byId('other-region').addEventListener('click', () => {
  ownRegion = true;
  const region = byId<HTMLInputElement>('region');
  region.value ||= stateFor(cityName(byId<HTMLInputElement>('city').value));
  save();
  paint();
  region.focus();
});
const cities = cityBox(byId<HTMLInputElement>('city'), (city) => {
  if (stateFor(cityName(city))) { byId<HTMLInputElement>('region').value = ''; ownRegion = false; }
  save();
  paint();
  showError(placeOf('city')!);
});
byId('city').addEventListener('blur', () => setTimeout(paintCity)); // the region box opens when the city is written

let ownNumber = false; // the founder wants another number for me
byId('other-number').addEventListener('click', () => {
  ownNumber = true;
  paint();
  byId('whatsapp').focus();
});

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
  if (place) showError(place, check().errors[place.dataset.q!]);
});
// Leaving a box with a wrong answer: say it now, not only at "Next"
form.addEventListener('change', (event) => {
  const box = event.target as HTMLInputElement;
  const place = box.closest<HTMLElement>('[data-q]');
  if (!place || box.type === 'file' || !box.value || /^(product|promises|city)/.test(place.dataset.q!)) return;
  showError(place, check().errors[place.dataset.q!]);
});
// ---------- Photos ----------

const pickers = photoPickers(form, () => shots, () => {
  paint();
  save();
  void saveShots(shots).then((saved) => {
    if (!saved) byId('saved').textContent = 'Answers saved. Photos stay only while this page is open.';
  });
});

// ---------- Check and send ----------

function showReview() {
  const { errors, listing: b } = check();
  byId('public-order').textContent = ['Your page', b.orderTo && `and ${b.orderTo}`].filter(Boolean).join(' ');
  byId('private-answers').textContent = [b.whatsapp !== b.orderTo && b.whatsapp, b.email, b.revenue && `income: ${b.revenue}`].filter(Boolean).join(', ') || 'Nothing. You gave us nothing private.';
  for (const place of form.querySelectorAll<HTMLElement>('[data-review]')) {
    const field = Object.keys(errors).find((name) => stepOf(name) === Number(place.dataset.review));
    place.textContent = field ? errors[field] : '';
  }
}
for (const rows of form.querySelectorAll('[data-rows]')) rows.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLElement>('[data-go]');
  if (!button) return;
  fixing = true;
  goTo(Number(button.dataset.go));
  if (form.querySelector(`[data-review="${step}"]`)!.textContent) stepIsFine(check().errors); // shows at once what is wrong there
});

const human = humanCheck(byId('human'));

async function send() {
  if (pickers.working()) return say('Your photos are not ready yet. Please wait a moment.');
  sending = true;
  nextButton.disabled = true;
  nextButton.textContent = 'Sending…';
  say();
  await human.ask();

  const body = new FormData();
  const seconds = Math.round((Date.now() - draft.startedAt) / 1000);
  body.set('answers', JSON.stringify({ ...readAnswers(), sendId: draft.sendId, seconds }));
  body.set('human', human.token());
  addPhotos(body, shots, checkListing(readAnswers()).slots);

  let result: { ref?: string; more?: string; photosMissing?: number; message?: string; errors?: Record<string, string>; again?: boolean } = {};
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
      sessionStorage.setItem('hp-sent', JSON.stringify({ ref: result.ref, more: result.more, name: listing.name, category: listing.category, city: listing.city }));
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
  if (result.again) human.again();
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
  cities.set('');
  draft = newDraft();
  shots = noShots();
  fixing = ownRegion = ownNumber = false;
  byId('again').hidden = true;
  byId('saved').textContent = '';
  for (const q of questions) showError(q);
  pickers.paint();
  changeOrderQuestion();
  paint();
  goTo(0);
});

// ---------- Start ----------

// Back from the thank-you page: some phones show the old, sent form again. Open it fresh.
addEventListener('pageshow', (event) => {
  if (event.persisted && sending) location.reload();
});

// Invited by MAS: fill in what he knows, but never over the founder's own words
if (form.dataset.invited && !draft.answers.name) {
  const { name, city, instagram } = JSON.parse(form.dataset.invited);
  draft.answers = { name, city, 'link-instagram': `@${instagram}`, ...draft.answers };
}
fillIn(form, draft.answers);
cities.set(draft.answers.city ?? '');
wasNumber = takesNumber();
changeOrderQuestion();
showStep(firstStep, false);
paint();
byId('again').hidden = !old;
void loadShots().then((saved) => {
  // Photos chosen in the first moment stay in front of the saved ones
  for (const field of Object.keys(shots) as PhotoField[]) if (!shots[field].length) shots[field] = saved[field];
  pickers.paint();
  paint();
});
