// Fills the list "Shops on this phone" from the copies that our helper kept. Used when there is no internet.
export async function showSeen(box: HTMLElement, leaveOut: string[] = []): Promise<number> {
  if (!('caches' in window)) return 0;
  const shops = new Map<string, { name: string; photo: string; at: number }>();
  try {
    for (const place of ['mine', 'pages']) {
      const cache = await caches.open(place);
      for (const request of await cache.keys()) {
        const page = new URL(request.url).pathname;
        const answer = page.startsWith('/b/') && (await cache.match(request));
        if (!answer) continue;
        const html = new DOMParser().parseFromString(await answer.text(), 'text/html'); // only read, nothing in it runs
        const name = html.title.replace(' | Halalpreneur', '');
        const photo = html.querySelector<HTMLImageElement>('.biz .win img')?.getAttribute('src') ?? '';
        shops.set(page, { name, photo, at: Number(answer.headers.get('X-Kept-On')) });
      }
    }
  } catch { return 0; }
  const rows = [...shops].filter(([page]) => !leaveOut.includes(page.slice(3))).sort((a, b) => b[1].at - a[1].at).slice(0, 20).map(([page, shop]) => {
    const row = document.createElement('a');
    row.className = 'go seen';
    row.href = page;
    const picture = document.createElement('span');
    if (shop.photo.startsWith('/photo')) {
      const img = new Image();
      img.alt = '';
      img.onerror = () => img.remove();
      img.src = shop.photo;
      picture.append(img);
    }
    const name = document.createElement('b');
    name.textContent = shop.name;
    const day = document.createElement('small');
    day.textContent = `As it was on ${new Date(shop.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}`;
    row.append(picture, name, day);
    return row;
  });
  box.replaceChildren(...rows);
  return rows.length;
}
