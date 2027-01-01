// Makes the one order button of a business, and checks links that founders give us.
import type { Business } from './businesses';

// Only links that start with https:// are allowed. Everything else is dropped.
export function safeLink(url: string): string {
  return /^https:\/\/[^\s"'<>]+$/i.test(url) ? url : '';
}

// The button needs only these answers. The founder form uses it too, before a business is saved.
type Order = Pick<Business, 'name' | 'stage' | 'orderBy' | 'orderTo'>;

export const orderMessage = (b: Order) =>
  `Assalamu alaikum, I found ${b.name} on Halalpreneur. I would like to ${b.stage === 'Idea' ? 'know more' : 'order'}…`;

/** For "Order this". The city is always the last line, so the page can change it when the customer types another one. */
export function productMessage(b: Order, p: { name: string; price: string }, city = ''): string {
  const price = /\d|free/i.test(p.price) ? p.price : 'please tell me'; // the founder wrote "Ask for price"
  return `Assalamu alaikum, I found ${b.name} on Halalpreneur. I would like to ${b.stage === 'Idea' ? 'know more about' : 'order'}:\n\n${p.name}\nPrice: ${price}\nCity: ${city}`;
}
/** One more line in a ready message. The city stays the last line. */
export const addLine = (message: string, line: string) => (/\n+City: .*$/.test(message) ? message.replace(/\n+City: .*$/, (city) => `\n${line}${city}`) : `${message}\n${line}`);
export const withCity = (message: string, city: string) => message.replace(/City: .*$/, () => `City: ${city}`);

/** The button next to one product. Only WhatsApp can open with a ready message. For Instagram we copy it. */
export function productButton(b: Order, p: { name: string; price: string }, city = '', note = '') {
  const { href } = orderButton(b);
  const ready = b.orderBy === 'whatsapp' || b.orderBy === 'instagram' ? productMessage(b, p, city) : '';
  const message = ready && note ? addLine(ready, note) : ready;
  return {
    label: b.stage === 'Idea' ? 'Ask about this' : b.orderBy === 'app' ? 'Get this' : 'Order this',
    href: b.orderBy === 'whatsapp' && href ? whatsappLink(b.orderTo, message) : href,
    message,
  };
}
export const whatsappLink = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

export function orderButton(b: Order, note = ''): { label: string; href: string } {
  const digits = b.orderTo.replace(/\D/g, ''); // +91 98… becomes 9198…
  switch (b.orderBy) {
    case 'whatsapp':
      return {
        label: b.stage === 'Idea' ? 'Message on WhatsApp' : 'Order on WhatsApp',
        href: digits && whatsappLink(digits, note ? addLine(orderMessage(b), note) : orderMessage(b)),
      };
    case 'phone':
      return { label: 'Call to order', href: digits && `tel:+${digits}` };
    case 'website':
      return { label: 'Order on their website', href: safeLink(b.orderTo) };
    case 'app':
      return { label: 'Get the app', href: safeLink(b.orderTo) };
    case 'instagram':
      return { label: 'Message on Instagram', href: safeLink(b.orderTo) };
  }
}
