// The shops that somebody told us about stay in a small list on their own phone: { ticket, shop }.
// We get only the ticket, a random number. With it the phone asks: is my shop live now?
export interface MyTip { ticket: string; shop: string }

export function myTips(): MyTip[] {
  try {
    const list = JSON.parse(localStorage.getItem('tips') ?? '[]');
    return Array.isArray(list) ? list.filter((t) => t?.ticket && t.shop) : [];
  } catch {
    return [];
  }
}
export function keepTip(tip: MyTip) {
  try {
    localStorage.setItem('tips', JSON.stringify([...myTips().filter((t) => t.shop.toLowerCase() !== tip.shop.toLowerCase()), tip].slice(-30)));
  } catch {
    // This browser has no memory. The tip still arrived.
  }
}

const places = document.querySelectorAll<HTMLElement>('[data-tip-news]');
const tickets = myTips().map((t) => t.ticket);
if (places.length && tickets.length)
  void fetch('/api/tip-news', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tickets }) })
    .then((answer) => answer.json())
    .then(({ live }: { live: { name: string; slug: string }[] }) => {
      if (!live?.length) return;
      for (const place of places) {
        place.replaceChildren(...live.slice(-3).map((shop) => {
          const link = Object.assign(document.createElement('a'), { className: 'offer', href: `/b/${shop.slug}`, textContent: `${shop.name} is live now, because you told us. JazakAllahu khairan. ` });
          link.append(Object.assign(document.createElement('u'), { textContent: 'See the page' }));
          return link;
        }));
        place.hidden = false;
      }
    })
    .catch(() => {}); // no news today
