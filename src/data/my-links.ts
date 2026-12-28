// Reads MAS's own words and links from my-content/my-details.txt.
// Whatever is empty there is hidden on the website.
import details from '../../my-content/my-details.txt?raw';
import { safeLink } from './order';

const titles = ['About me', 'YouTube link', 'Purevesting link', 'WhatsApp Channel link', 'Contact email'];

// Gives the text after a title, up to the next title.
function after(title: string): string {
  const lines = details.split(/\r?\n/);
  const isTitle = (line: string, t: string) => line.toLowerCase().startsWith(t.toLowerCase()) && line.includes(':');
  const start = lines.findIndex((line) => isTitle(line, title));
  if (start < 0) return '';
  const length = lines.slice(start + 1).findIndex((line) => titles.some((t) => isTitle(line, t)));
  const part = lines.slice(start, length < 0 ? undefined : start + 1 + length).join('\n');
  return part.slice(part.indexOf(':') + 1).trim();
}

const email = after('Contact email');

export const aboutMe = after('About me').split(/\n+/).filter(Boolean); // one item for each paragraph
export const myLinks = {
  instagram: 'https://www.instagram.com/halal_preneur1/',
  youtube: safeLink(after('YouTube link')),
  purevesting: safeLink(after('Purevesting link')),
  whatsappChannel: safeLink(after('WhatsApp Channel link')),
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '',
};
