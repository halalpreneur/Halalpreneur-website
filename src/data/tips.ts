// "I know a good shop": the rules that the phone and the server share.
import { readCity } from './cities';
import { clean, hasEmail, hasPhone } from './listing';

const notNames = ['p', 'reel', 'reels', 'stories', 'explore', 'tv', 'accounts', 'direct', 'share'];

/** "@Shop", "shop" or "https://www.instagram.com/shop/?igsh=…" becomes "shop". Empty = this is no Instagram name. */
export function readInstagram(value: unknown): string {
  const text = clean(value).replace(/\s/g, '');
  const link = text.match(/^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/([^/?#]+)/i)?.[1];
  const name = (link ?? text.replace(/^@/, '')).toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(name) && !/^\d{10,}$/.test(name) && !notNames.includes(name) ? name : '';
}

export interface Tip { shop: string; city: string; instagram: string }

export function checkTip(raw: Record<string, unknown>): { tip?: Tip; field: string; message: string } {
  const wrong = (field: string, message: string) => ({ field, message });
  const shop = clean(raw.shop);
  const city = readCity(raw.city);
  const instagram = readInstagram(raw.instagram);
  if (!shop) return wrong('shop', 'Please write the name of the shop.');
  if (shop.length > 50) return wrong('shop', 'This name is too long. Please use up to 50 letters.');
  if (hasPhone(shop) || hasEmail(shop)) return wrong('shop', 'Please write only the name. No phone number and no email.');
  if (!city) return wrong('city', 'Please write the city.');
  if (!instagram) return wrong('instagram', 'Please check the Instagram name. Open the page of the shop, the name is at the top, like @yourshop.');
  return { tip: { shop, city, instagram }, field: '', message: '' };
}

/** The ready message for the owner. MAS can change it before he sends it. */
export const inviteMessage = (shop: string, link: string) =>
  `Assalamu alaikum, I am MAS from Halalpreneur, a free home for Muslim-owned businesses.\n\nSomeone who likes your work told us about ${shop}. Would you like a free page, with your photo, your price and your own order button? Customers pay you directly, we take nothing.\n\nIt takes about 2 minutes on your phone:\n${link}\n\nNothing is online before you say yes and we have checked it. If this is not for you, no problem at all.`;
