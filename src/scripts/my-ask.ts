// The customer's private page: remembers the request on this phone (for "Me"), counts order taps, and runs "Close" and "Delete".
import { tappedOrder } from './orders';
import { count, send } from './visit';
import { forgetAsk, keepAsk } from './asks';

const page = document.querySelector<HTMLElement>('.my-request');
if (page) {
  const code = page.dataset.code!;
  keepAsk(code, page.dataset.what!);
  for (const button of page.querySelectorAll<HTMLElement>('[data-order]'))
    button.addEventListener('click', () => {
      count('order', { slug: button.dataset.order });
      tappedOrder(button.dataset.order!, button.dataset.name!);
    });
  const problem = document.getElementById('problem')!;
  for (const button of page.querySelectorAll<HTMLButtonElement>('[data-do]'))
    button.addEventListener('click', async () => {
      const what = button.dataset.do!;
      // A second tap is the yes
      if (!button.dataset.sure) {
        button.dataset.sure = 'yes';
        button.textContent = what === 'delete' ? 'Tap again to delete for ever' : 'Tap again to close it';
        return;
      }
      button.disabled = true;
      if (await send('/api/ask', { code, do: what })) {
        if (what === 'delete') { forgetAsk(code); return location.assign('/me'); }
        return location.reload();
      }
      button.disabled = false;
      problem.textContent = 'It did not go through. Check your internet and try again.';
      problem.hidden = false;
    });
}
