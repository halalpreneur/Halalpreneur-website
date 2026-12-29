// The "I am human" check of Cloudflare (Turnstile). It comes only when MAS added the keys.
// The founder form, the investor request and "Report this page" use it.
export function humanCheck(place: HTMLElement) {
  let token = '';
  let box: string | undefined;
  let asking: Promise<void> | undefined;

  async function load() {
    try {
      const { turnstile } = await (await fetch('/api/list')).json();
      if (!turnstile) return;
      if (!(window as any).turnstile)
        await new Promise((done, fail) => {
          const script = document.createElement('script');
          script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
          script.onload = done;
          script.onerror = fail;
          document.head.append(script);
        });
      box = (window as any).turnstile.render(place, {
        sitekey: turnstile,
        callback: (answer: string) => (token = answer),
        'expired-callback': () => (token = ''),
      });
    } catch {
      asking = undefined; // no internet: try again at the next tap on Send
    }
  }
  return {
    ask: () => (asking ??= load()),
    token: () => token,
    again() {
      token = '';
      if (box) (window as any).turnstile.reset(box);
    },
  };
}
