// The ready WhatsApp messages from MAS to a founder. What he checks is in src/data/checks.ts

import { buyingFacts, linkKinds } from './listing';

export type MessageKind = 'live' | 'friday' | 'fix' | 'no';
interface About { ref: string; founder: string; name: string; to_founder: string }

/** What a founder can send to customers. "link" = their own rating link. */
const askCustomers = (link: string) =>
  `After an order has arrived, send this to your customer:\n\n“Assalamu alaikum, JazakAllahu khairan for your order. How was it? Please rate us here, it takes 10 seconds:\n${link}”\n\nPlease send it to every real customer, not to family or friends. We read each rating before it shows. We also show the bad ones when they are honest.`;
export const rateMessage = (b: About, link: string) =>
  `Assalamu alaikum ${b.founder.split(' ')[0]}, this is MAS from Halalpreneur.\n\nCustomers can now rate ${b.name}. Good ratings bring you more orders.\n\n${askCustomers(link)}`;

/** "mine" = the founder's private page /my/<code>. */
const yourPage = (link: string) =>
  `Your own private page is here. See where your listing is, how many people look, change prices and photos, or take a break. Only for you, please do not share it:\n${link}`;
export const pageMessage = (b: About, link: string) =>
  `Assalamu alaikum ${b.founder.split(' ')[0]}, this is MAS from Halalpreneur, about ${b.name}.\n\n${yourPage(link)}`;

export function founderMessage(kind: MessageKind, b: About, page: string, links: { rate?: string; mine?: string } = {}): string {
  const hello = `Assalamu alaikum ${b.founder.split(' ')[0]}, this is MAS from Halalpreneur.`;
  const end = `Your number: ${b.ref}`;
  if (kind === 'live')
    return `${hello}\n\nAlhamdulillah, the page of ${b.name} is live:\n${page}\n\nPlease look at it once, then share it with your customers.\n\nI made pictures for you: a Story, a poster with a QR code, and labels for your parcels:\n${page}/kit\n\n${links.mine ? `${yourPage(links.mine)}\n\n` : ''}${links.rate ? `${askCustomers(links.rate)}\n\n` : ''}${end}`;
  if (kind === 'friday')
    return `${hello}\n\nAlhamdulillah, we checked ${b.name} and it is ready. It opens this Friday, together with other new shops, in our Friday Drop.\n\nPlease tell your customers and friends to look on Friday. We send you the link as soon as your page is open.\n\n${links.mine ? `${yourPage(links.mine)}\n\n` : ''}${end}`;
  if (kind === 'fix')
    return `${hello}\n\nJazakAllahu khairan for sending ${b.name}. Before it goes live, please help us with this:\n\n${b.to_founder || '- '}\n\nYou can answer here, and we change it for you. ${links.mine ? yourPage(links.mine) : 'You do not need to fill the form again.'}\n\n${end}`;
  return `${hello}\n\nJazakAllahu khairan for sending ${b.name}. We looked at it carefully, and we are sorry, we can’t list it this time.${b.to_founder ? `\n\n${b.to_founder}` : ''}\n\nMay Allah put barakah in your work.\n\n${end}`;
}

export { whatsappLink as whatsapp } from './order';

export const statusNames: Record<string, string> = {
  new: 'New', friday: 'Ready for Friday', 'needs a fix': 'Needs a fix', approved: 'Live', rejected: 'Rejected', removed: 'Removed',
};

/** The names of the answers that a founder can add later, for admin. */
export function titleOf(key: string): string {
  const product = key.match(/^(product|price)(\d)$/);
  if (product) return `${product[1] === 'product' ? 'Product' : 'Price'} ${product[2]}`;
  const names: Record<string, string> = {
    line: 'One line', searchWords: 'Customers search for', offer: 'Offer', howToOrder: 'Good to know', about: 'About', why: 'Why they started', proof: 'Proud of',
    since: 'Since', lookingFor: 'Looking for', investors: 'Open to investors', photos: 'New photo', logo: 'Logo', founderPhoto: 'Photo of the founder',
  };
  return names[key] ?? buyingFacts.find((f) => f.key === key)?.title ?? linkKinds.find((l) => `link-${l.key}` === key)?.name ?? key.replace('productPhoto', 'Photo of product ');
}
