// The founder's private page ( /my/<code> ): where the listing is, the numbers in simple words, and one tip.

/** The end of the secret link. 24 signs of 0-9 and a-f: far too many to guess. */
export function newCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, '0')).join('');
}

export const todayInIndia = (plusDays = 0) => new Date(Date.now() + plusDays * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

// ---------- Pause ----------
export const noDay = '9999-12-31'; // paused until the founder says so
export const isPaused = (until: string) => until > todayInIndia();
/** "" = no day chosen. null = this day is not possible. */
export function readBackDay(text: string): string | null {
  if (!text) return noDay;
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text)) && text > todayInIndia() && text <= todayInIndia(366);
  return ok ? text : null;
}

// ---------- Where the listing is ----------
export const stepsToLive = ['We got it', 'We are checking it', 'It is live'];

export interface State { step: number; title: string; text: string; fix?: string }
export function stateOf(b: { status: string; seen_on: string; friday: number; to_founder: string; paused_until: string }): State {
  if (b.status === 'approved')
    return isPaused(b.paused_until)
      ? { step: 3, title: 'Taking a break', text: 'Your page is still there, but nobody can order, and your shop is not in the search.' }
      : { step: 3, title: 'It is live', text: 'Everybody can see your page and order from you.' };
  if (b.status === 'needs a fix') return { step: 2, title: 'It needs a fix', text: 'Please help us with this, then we look again:', fix: b.to_founder };
  if (b.status === 'rejected') return { step: 0, title: 'We can’t list it', text: 'We looked carefully, and we are sorry, we can’t list it this time.', fix: b.to_founder };
  if (b.status === 'removed') return { step: 0, title: 'It is not on the website', text: 'Your page is not on Halalpreneur now. To bring it back, please write to us.' };
  if (b.friday) return { step: 2, title: 'It is ready', text: 'We checked it. It opens on Friday, together with other new shops.' };
  if (b.seen_on) return { step: 2, title: 'We are checking it', text: 'We look at every listing by hand. We message you on WhatsApp.' };
  return { step: 1, title: 'We got it', text: 'Your listing is with us. We check it by hand, usually within 3 days.' };
}

// ---------- The numbers ----------
export interface Counts { week: number; total: number }
export interface Numbers { views: Counts; orders: Counts; saves: Counts; shares: Counts; scans: Counts }

export const numberWords: { key: keyof Numbers; title: string; means: string }[] = [
  { key: 'views', title: 'People saw your page', means: 'Visits to your page. One person who looks twice within half an hour counts once.' },
  { key: 'orders', title: 'Tapped order', means: 'They tapped your order button. It does not mean they bought: you know that from your chat.' },
  { key: 'saves', title: 'Saved your shop', means: 'They tapped the heart and keep you in their list. A heart taken back is not counted.' },
  { key: 'shares', title: 'Shared your page', means: 'They tapped “Share this page” to send it to somebody.' },
  { key: 'scans', title: 'Scanned your QR code', means: 'They came from your poster or a parcel label.' },
];

// ---------- One tip ----------
export interface TipFacts {
  photos: number; products: number; productsWithPhoto: number; buyingFacts: number; about: boolean; founderPhoto: boolean;
  offer: boolean; searchWords: boolean; ratings: number; views: number; idea: boolean;
}
export interface Tip { title: string; why: string; button: string; to: 'change' | 'kit' | 'rate'; place?: string }

/** The one thing that helps most now. Always only one, so it gets done. */
export function tipFor(f: TipFacts): Tip {
  const change = (title: string, why: string, button: string, place: string): Tip => ({ title, why, button, to: 'change', place });
  if (f.photos === 0) return change('Add a photo', 'Without a photo people do not order.', 'Add a photo', 'photos');
  if (f.photos === 1) return change('Add a second photo', 'People like to look from two sides before they order.', 'Add a photo', 'photos');
  if (f.products === 0) return change('Add a product with its price', 'Then people order it with one tap, and do not have to ask the price.', 'Add a product', 'products');
  if (f.productsWithPhoto < f.products) return change('Give every product a photo', 'Products with a photo get more orders.', 'Add the photos', 'products');
  if (f.buyingFacts === 0) return change('Say how delivery and payment work', 'People who know this order without asking first.', 'Write it', 'facts');
  if (!f.about) return change('Write a few lines about your business', 'What you make, and what makes it good.', 'Write it', 'story');
  if (!f.searchWords) return change('Add the words customers search for', 'Then our search finds you, also with other words.', 'Add the words', 'products');
  if (f.ratings === 0 && !f.idea) return { title: 'Ask a customer for a rating', why: 'Stars make new people trust you.', button: 'Get my rating link', to: 'rate' };
  if (!f.founderPhoto) return change('Add a photo of you', 'People like to buy from a person they can see. Only if you like.', 'Add it', 'story');
  if (!f.offer) return change('Give our visitors a small offer', 'It brings the first orders.', 'Write an offer', 'products');
  if (f.views < 50) return { title: 'Share your Story picture', why: 'The more people see your page, the more order.', button: 'Open my founder kit', to: 'kit' };
  return { title: 'Put a label in every parcel', why: 'Your customer scans it and orders again.', button: 'Open my founder kit', to: 'kit' };
}
