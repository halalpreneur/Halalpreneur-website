// "Order this": puts the city of the customer into the ready message. The city stays on this phone.
import { cityName } from '../data/india';
import { withCity } from '../data/order';
import { cityBox, saveCity, savedCity } from './city-box';

const products = document.getElementById('products');
const box = document.getElementById('my-city') as HTMLInputElement | null;
if (products && box) {
  const buttons = [...products.querySelectorAll<HTMLAnchorElement>('[data-message]')];
  const only = products.dataset.only; // the founder sells only in this city
  const put = (city: string) => {
    for (const button of buttons) {
      button.dataset.message = withCity(button.dataset.message!, city);
      if (button.href.startsWith('https://wa.me/')) button.href = `${button.href.split('?')[0]}?text=${encodeURIComponent(button.dataset.message)}`;
    }
    document.getElementById('other-city')!.hidden = !only || !city || cityName(city) === cityName(only);
  };
  const { set } = cityBox(box, (city) => { saveCity(city); put(city); });
  const saved = savedCity(); // chosen before, in the search bar
  if (saved) set(saved);
  put(box.value);
  box.addEventListener('input', () => put(box.value.trim())); // also right when somebody types and taps at once

  // Instagram can't open with a ready message, so we copy it. No permission to copy? Then we say nothing about it.
  const note = document.getElementById('copy-note');
  if (note && navigator.clipboard) {
    note.hidden = false;
    for (const button of buttons) button.addEventListener('click', () => {
      navigator.clipboard.writeText(button.dataset.message!).then(
        () => (note.textContent = 'Your order is copied. Paste it in the Instagram chat.'),
        () => (note.hidden = true),
      );
    });
  }
}
