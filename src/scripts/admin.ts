// Small helpers on the page of one business in admin. Approve, Reject and the others work without this file.
import { whatsapp } from '../data/review';
import { shrinkPhoto } from './shrink-photo';

// 1. MAS can change a ready message. The WhatsApp button always uses the words in the box.
for (const part of document.querySelectorAll<HTMLElement>('[data-message]')) {
  const box = part.querySelector('textarea')!;
  const button = part.querySelector('a')!;
  box.addEventListener('input', () => (button.href = whatsapp(part.dataset.message!, box.value)));
}

// 2. The ticks stay when MAS goes to WhatsApp and comes back, or the phone loads the page again.
const ticks = document.querySelector<HTMLElement>('[data-remember]');
if (ticks) {
  const place = `ticks-${ticks.dataset.remember}`;
  const boxes = [...ticks.querySelectorAll<HTMLInputElement>('input')];
  try {
    const saved = sessionStorage.getItem(place)?.split(',') ?? [];
    for (const box of boxes) box.checked ||= saved.includes(box.name);
    ticks.addEventListener('change', () => sessionStorage.setItem(place, boxes.filter((b) => b.checked).map((b) => b.name).join(',')));
  } catch {
    // This browser has no memory. Then the ticks are simply empty after a reload.
  }
}

// 3. A new photo is made small on the phone first, then sent.
const photo = document.getElementById('new-photo') as HTMLInputElement | null;
photo?.addEventListener('change', async () => {
  const file = photo.files?.[0];
  if (!file) return;
  const error = document.getElementById('photo-error')!;
  const text = photo.nextElementSibling!;
  error.hidden = true;
  photo.disabled = true;
  text.textContent = 'Saving the photo…';
  try {
    const { big, small } = await shrinkPhoto(file);
    const form = new FormData(photo.form!);
    form.set('photo-big', big);
    form.set('photo-small', small);
    const answer = await fetch('/admin/do', { method: 'POST', body: form });
    if (!answer.ok) throw new Error('The photo could not be saved. Please load the page again.');
    location.replace(answer.url.split('#')[0]); // shows the business again, with the new photo
  } catch (problem) {
    error.textContent = (problem as Error).message;
    error.hidden = false;
    photo.disabled = false;
    photo.value = '';
    text.textContent = 'Choose the photo';
  }
});
