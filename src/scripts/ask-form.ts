// The form "Ask the ummah": a number against double sending, words from the address, and the examples.
const form = document.querySelector<HTMLFormElement>('.ask-form');
if (form) {
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  field('sendId').value = crypto.randomUUID();
  const address = new URLSearchParams(location.search); // from "Tell us what you need" or a search page
  field('what').value = (address.get('what') ?? '').slice(0, 200);
  field('city').value = (address.get('city') ?? localStorage.getItem('city') ?? '').slice(0, 40);
  for (const button of form.querySelectorAll<HTMLButtonElement>('.example'))
    button.addEventListener('click', () => {
      field('what').value = button.textContent!;
      field('what').focus();
    });
}
