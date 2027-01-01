// The founder's private page: remembers on this phone which shop is the founder's own, and runs its buttons.
import { itIsMine, send } from './visit';

const page = document.querySelector<HTMLElement>('.my-page');
if (page) {
  if (page.dataset.own) itIsMine(page.dataset.own);
  const problem = document.getElementById('problem')!;
  for (const button of page.querySelectorAll<HTMLButtonElement>('[data-do]'))
    button.addEventListener('click', async () => {
      button.disabled = true;
      problem.hidden = true;
      const until = button.dataset.do === 'pause' ? (document.getElementById('back') as HTMLInputElement).value : '';
      if (await send('/api/my', { code: page.dataset.code, do: button.dataset.do, until })) return location.reload();
      button.disabled = false;
      problem.textContent = 'It did not go through. Check your internet and the day you chose, then try again.';
      problem.hidden = false;
      problem.scrollIntoView({ block: 'center' });
    });
}
