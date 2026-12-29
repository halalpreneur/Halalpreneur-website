// What MAS checks before a business goes live, and the ready WhatsApp messages to the founder.

// "fix" = what the founder reads when this point is not good yet.
export const checks = [
  { key: 'photos', text: 'The photos are real', fix: 'Photos: please send me 3 to 5 real photos of your own products or work.' },
  { key: 'links', text: 'All links work', fix: 'Links: one of your links does not open. Please send me the right one.' },
  { key: 'prices', text: 'The prices are honest and clear', fix: 'Prices: please send me the full price of each product.' },
  { key: 'number', text: 'The order number or link works', fix: 'Order number: I could not reach you there. Please send me the right number or link.' },
  { key: 'halal', text: 'Nothing haram', fix: 'One product does not fit our rules. Please tell me more about it, or we leave it out.' },
  { key: 'money', text: 'No investment or “fixed return” offer', fix: 'Please take out the part about investment or returns. We can’t show that.' },
];

export type MessageKind = 'live' | 'fix' | 'no';
interface About { ref: string; founder: string; name: string; to_founder: string }

/** What a founder can send to customers. "link" = their own rating link. */
const askCustomers = (link: string) =>
  `After an order has arrived, send this to your customer:\n\n“Assalamu alaikum, JazakAllahu khairan for your order. How was it? Please rate us here, it takes 10 seconds:\n${link}”\n\nPlease send it to every real customer, not to family or friends. I read each rating before it shows. I also show the bad ones when they are honest.`;
export const rateMessage = (b: About, link: string) =>
  `Assalamu alaikum ${b.founder.split(' ')[0]}, this is MAS from Halalpreneur.\n\nCustomers can now rate ${b.name}. Good ratings bring you more orders.\n\n${askCustomers(link)}`;

export function founderMessage(kind: MessageKind, b: About, page: string, rateLink = ''): string {
  const hello = `Assalamu alaikum ${b.founder.split(' ')[0]}, this is MAS from Halalpreneur.`;
  const end = `Your number: ${b.ref}`;
  if (kind === 'live')
    return `${hello}\n\nAlhamdulillah, the page of ${b.name} is live:\n${page}\n\nPlease look at it once, then share it with your customers. If you want a change, tell me here.\n\n${rateLink && `${askCustomers(rateLink)}\n\n`}${end}`;
  if (kind === 'fix')
    return `${hello}\n\nJazakAllahu khairan for sending ${b.name}. Before it goes live, please help me with this:\n\n${b.to_founder || '- '}\n\nYou can answer here. I change it for you, so you do not need to fill the form again.\n\n${end}`;
  return `${hello}\n\nJazakAllahu khairan for sending ${b.name}. I looked at it carefully, and I am sorry, I can’t list it this time.${b.to_founder ? `\n\n${b.to_founder}` : ''}\n\nMay Allah put barakah in your work.\n\n${end}`;
}

export const whatsapp = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

export const statusNames: Record<string, string> = {
  new: 'New', 'needs a fix': 'Needs a fix', approved: 'Live', rejected: 'Rejected', removed: 'Removed',
};
