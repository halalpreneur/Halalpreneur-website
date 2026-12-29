// Sends a small form (report, investor request, rating) to our server, and says thank you in its place.
//   <form data-send="/api/report" data-thanks="…">  with a <p role="alert"> for problems and a <div data-human>
import { humanCheck } from './human-check';

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-send]')) {
  const button = form.querySelector('button')!;
  const problem = form.querySelector<HTMLElement>('[role=alert]')!;
  const human = humanCheck(form.querySelector('[data-human]')!);
  const start = Date.now();
  const label = button.textContent!;
  form.addEventListener('focusin', () => void human.ask(), { once: true });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = 'Sending…';
    problem.textContent = '';
    await human.ask();

    let result: { ok?: boolean; message?: string; field?: string; again?: boolean };
    try {
      const sent = { ...Object.fromEntries(new FormData(form)), seconds: (Date.now() - start) / 1000, human: human.token() };
      const answer = await fetch(form.dataset.send!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sent),
        signal: AbortSignal.timeout(30_000),
      });
      result = await answer.json();
    } catch {
      result = { message: 'It did not go through. Please check your internet and tap again. Your words are still here.' };
    }

    if (result.ok) {
      form.dispatchEvent(new Event('sent', { bubbles: true })); // the rating wants to know
      const thanks = document.createElement('p');
      thanks.className = 'lead sent';
      thanks.tabIndex = -1;
      thanks.textContent = form.dataset.thanks!;
      form.replaceWith(thanks);
      thanks.focus(); // so a screen reader says it
      return;
    }
    button.disabled = false;
    button.textContent = label;
    problem.textContent = result.message ?? 'It did not go through. Please try again in a few minutes.';
    if (result.again) human.again();
    if (result.field) form.querySelector<HTMLElement>(`[name="${result.field}"]`)?.focus();
  });
}
