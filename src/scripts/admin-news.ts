// Helps MAS on the pages News and Friday Drop: the preview, how many phones get it, a try on his own phone,
// moving an open message along, and making the push key. Sending itself works without this file.
const post = async (form: FormData): Promise<Record<string, any>> => (await fetch('/admin/news/do', { method: 'POST', body: form })).json();
const number = (n: number) => n.toLocaleString('en-IN');
const phones = (n: number) => `${number(n)} ${n === 1 ? 'phone' : 'phones'}`;

const form = document.querySelector<HTMLFormElement>('[data-news-form]');
if (form) {
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const count = document.getElementById('news-count')!;
  const card = form.querySelector('[data-notice]')!;

  // 1. How it looks
  const draw = () => {
    card.querySelector('[data-notice-title]')!.textContent = field('title').value || 'Your title';
    card.querySelector('[data-notice-words]')!.textContent = field('words').value || 'Your line';
  };
  form.addEventListener('input', draw);
  draw();

  // 2. Who gets it
  let turn = 0;
  async function ask() {
    const mine = ++turn;
    try {
      const search = new URLSearchParams({ city: field('city').value, category: field('category').value });
      const { all, get, night } = (await (await fetch(`/admin/news/count?${search}`)).json()) as { all: number; get: number; night: number };
      if (mine !== turn) return; // a newer question is on its way
      count.textContent = all === 0 ? 'No phone fits. Nobody would get it.'
        : [`${phones(get)} ${get === 1 ? 'gets' : 'get'} it.`,
          all > get && `${number(all - get)} more had 2 messages this week, so not this one.`,
          night > 0 && `${night === get ? 'It is night there now. They get it' : `${phones(night)} of these ${night === 1 ? 'has' : 'have'} night now and ${night === 1 ? 'gets' : 'get'} it`} after 9 in the morning.`].filter(Boolean).join(' ');
    } catch {
      if (mine === turn) count.textContent = 'I could not count the phones. Please load the page again.';
    }
  }
  let later: ReturnType<typeof setTimeout>;
  const soon = () => { clearTimeout(later); later = setTimeout(ask, 400); };
  field('city').addEventListener('input', soon);
  field('category').addEventListener('change', soon);
  void ask();

  // 3. First on his own phone. It counts for nobody
  const note = document.getElementById('news-tried')!;
  document.getElementById('news-try')!.addEventListener('click', async () => {
    const here = await navigator.serviceWorker?.getRegistration().then((it) => it?.pushManager?.getSubscription()).catch(() => null);
    if (!here) return void (note.innerHTML = 'Notifications are not on here. Turn them on at <a href="/news">Hear about new shops</a> first. On an iPhone do both in the app on your home screen.');
    const data = new FormData(form);
    data.set('action', 'try');
    data.set('address', here.endpoint);
    note.textContent = 'Sending…';
    const { result } = await post(data).catch(() => ({ result: 'failed' }));
    note.textContent = { sent: 'Sent. It comes in a few seconds.', empty: 'Please write a title and a line first.', city: 'I do not understand this city.' }[result as string] ?? 'It did not go out. Turn notifications off and on again at “Hear about new shops”, then try once more.';
  });
}

// 4. A message on its way: while this page is open it goes faster than the clock of the server ( once a minute )
for (const one of document.querySelectorAll<HTMLElement>('[data-sending]')) {
  const progress = one.querySelector('[data-progress]')!;
  void (async () => {
    while (one.isConnected) {
      if (document.visibilityState === 'visible') {
        const data = new FormData();
        data.set('action', 'go');
        data.set('id', one.dataset.sending!);
        const now = await post(data).catch(() => null);
        if (now) one.querySelector('[data-sent]')!.textContent = number(now.sent ?? 0);
        if (now && now.status !== 'sending') return void (progress.textContent = 'All sent.');
        if (now?.waits) return void (progress.textContent = 'The rest have night now, or did not answer. We try them again by ourselves, for one day.');
        if (now) progress.textContent = 'Going out now…';
        if (now) { await new Promise((done) => setTimeout(done, 300)); continue; }
      }
      await new Promise((done) => setTimeout(done, 5000));
    }
  })();
}

// 5. The push key. It is made on this phone and goes only into the clipboard
document.getElementById('new-key')?.addEventListener('click', async (event) => {
  const button = event.currentTarget as HTMLButtonElement;
  const note = document.getElementById('new-key-note')!;
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const open = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  const { d } = await crypto.subtle.exportKey('jwk', pair.privateKey);
  try {
    await navigator.clipboard.writeText(`${open}.${d}`);
    button.textContent = 'Copied';
    button.disabled = true; // a second tap would make another key
    note.textContent = 'Now paste it into your password manager, then into Cloudflare. Never send it in a chat.';
  } catch {
    note.textContent = 'Your browser did not allow copying. Please open this page in Chrome or Safari.';
  }
});
