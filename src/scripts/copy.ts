// A button that copies a text:  <button data-copy="https://…">  or  data-copy="#box" for the words in a box
for (const button of document.querySelectorAll<HTMLElement>('[data-copy]')) {
  const label = button.textContent!;
  button.setAttribute('aria-live', 'polite');
  button.addEventListener('click', async () => {
    const what = button.dataset.copy!;
    const box = what.startsWith('#') ? (document.querySelector(what) as HTMLTextAreaElement) : null;
    try {
      await navigator.clipboard.writeText(box ? box.value : new URL(what, location.href).href);
      button.textContent = 'Copied';
      setTimeout(() => (button.textContent = label), 2500);
    } catch {
      prompt('Press and hold the text to copy it:', box ? box.value : what);
    }
  });
}
