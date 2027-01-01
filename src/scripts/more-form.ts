// Runs "Change my page" ( /my/<code>/change ). It sends only what the founder really changed.
import { checkListing, maxPhotos, moreKeys } from '../data/listing';
import { noShots } from './draft';
import { addPhotos, errorPlaces, fillIn, paintBoxes, photoPickers, readAnswers, showError, toFirstError } from './form-parts';
import { humanCheck } from './human-check';

const form = document.getElementById('more') as HTMLFormElement | null;
if (form) {
  const before: Record<string, string> = JSON.parse(form.dataset.answers!);
  const shots = noShots();
  const start = Date.now();
  const button = document.getElementById('send-more') as HTMLButtonElement;
  const problem = form.querySelector<HTMLElement>('[role=alert]')!;
  const human = humanCheck(form.querySelector('[data-human]')!);
  const { questions, placeOf } = errorPlaces(form);
  const pickers = photoPickers(form, () => shots, () => {});
  form.addEventListener('focusin', () => void human.ask(), { once: true });

  const now = () => {
    const answers = readAnswers(form);
    return Object.fromEntries(moreKeys.map((key) => [key, (answers[key] ?? '').trim()]));
  };
  // Only the questions on this page can be wrong here. The others were fine when the founder sent the form
  const errors = () => Object.entries(checkListing(now()).errors).filter(([field]) => moreKeys.includes(field));

  fillIn(form, before);
  paintBoxes(form);
  // Photos that are there already: which ones go, and which is the main one
  const gone = () => readAnswers(form).gone ?? '';
  const main = () => readAnswers(form).first ?? '';
  const photosChanged = () => gone() !== form.dataset.gone || main() !== (form.dataset.first ?? '');
  /** How many photos of the business stay, with the ones that wait already. */
  const staying = () => form.querySelectorAll('input[name=first]').length - [...form.querySelectorAll<HTMLInputElement>('input[name=first]')].filter((r) => gone().split('\n').includes(r.value)).length + Number(form.dataset.sent);
  form.addEventListener('input', (event) => {
    if ((event.target as HTMLInputElement).type !== 'file') paintBoxes(form);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const say = (text: string) => (problem.textContent = text);
    say('');
    if (pickers.working()) return say('Your photos are not ready yet. Please wait a moment.');
    for (const q of questions) showError(q);
    const wrong = errors();
    const had = form.querySelectorAll('input[name=first]').length;
    const room = maxPhotos - staying();
    if (shots.photos.length > room) wrong.push(['photos', room > 0 ? `There is room for ${room} more. Take some away first.` : 'Your page is full. Take an old photo away first.']);
    if (had && !staying() && !shots.photos.length) wrong.push(['photos', 'Please keep or add at least one photo.']);
    for (const [field, text] of wrong) showError(placeOf(field)!, text);
    if (wrong.length) return toFirstError(form);

    const answers = now();
    const changed = Object.fromEntries(moreKeys.filter((key) => answers[key] !== (before[key] ?? '')).map((key) => [key, answers[key]]));
    if (!Object.keys(changed).length && !photosChanged() && !Object.values(shots).some((list) => list.length)) return say('Nothing is different yet. Please add something first.');
    say('');
    button.disabled = true;
    button.textContent = 'Sending…';
    await human.ask();
    const body = new FormData();
    body.set('answers', JSON.stringify({ ...changed, gone: gone(), first: main(), code: form.dataset.code, 'leave-empty': readAnswers(form)['leave-empty'] ?? '', seconds: Math.round((Date.now() - start) / 1000) }));
    body.set('human', human.token());
    addPhotos(body, shots, checkListing(answers).slots);

    let result: { ok?: boolean; photosMissing?: number; message?: string; errors?: Record<string, string>; again?: boolean };
    try {
      result = await (await fetch('/api/more', { method: 'POST', body, signal: AbortSignal.timeout(120_000) })).json();
    } catch {
      result = { message: 'It did not go through. Please check your internet and tap again. Your answers are still here.' };
    }
    if (result.ok) {
      form.hidden = true;
      document.getElementById('more-thanks')!.hidden = false;
      if (result.photosMissing) document.getElementById('more-news')!.textContent = 'Your answers are with us. Some photos did not arrive, so please send them to us on WhatsApp.';
      scrollTo(0, 0);
      return document.querySelector<HTMLElement>('#more-thanks h2')!.focus({ preventScroll: true });
    }
    button.disabled = false;
    button.textContent = 'Send my change';
    if (result.again) human.again();
    for (const [field, text] of Object.entries(result.errors ?? {})) { const place = placeOf(field); if (place) showError(place, text); }
    say(result.message ?? 'Something needs a fix.');
    if (result.errors) toFirstError(form);
  });
}
