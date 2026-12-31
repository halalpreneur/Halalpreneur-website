// The ready WhatsApp messages from MAS to a founder. What he checks is in src/data/checks.ts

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

export { whatsappLink as whatsapp } from './order';

export const statusNames: Record<string, string> = {
  new: 'New', 'needs a fix': 'Needs a fix', approved: 'Live', rejected: 'Rejected', removed: 'Removed',
};
