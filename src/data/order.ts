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

export function orderButton(b: Order): { label: string; href: string } {
  const digits = b.orderTo.replace(/\D/g, ''); // +91 98… becomes 9198…
  switch (b.orderBy) {
    case 'whatsapp':
      return {
        label: b.stage === 'Idea' ? 'Message on WhatsApp' : 'Order on WhatsApp',
        href: digits && `https://wa.me/${digits}?text=${encodeURIComponent(orderMessage(b))}`,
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
