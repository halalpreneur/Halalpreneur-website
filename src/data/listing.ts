// The rules of the founder form: the questions, how long an answer may be, and what is allowed.
// The form uses this file on the phone, to help the founder at once.
// The server uses the SAME file again, because a bad person can skip the form and send anything.
import { categories } from './categories';
import { cityName, stateFor } from './india';
import { safeLink } from './order';

export const sellsIn = ['my city', 'across India', 'online', 'outside India'];
export const stages = ['Idea', 'Building', 'Launched'];
export const orderWays = ['whatsapp', 'phone', 'website', 'app', 'instagram'];
export const wishes = ['Customers', 'Advice', 'A co-founder', 'Partners', 'Suppliers', 'People to work with', 'Shops to sell in'];
export const revenues = ['Nothing yet', 'Under ₹10,000', '₹10,000 to ₹50,000', '₹50,000 to ₹1 lakh', '₹1 lakh to ₹5 lakh', '₹5 lakh to ₹25 lakh', 'More than ₹25 lakh'];

// The 4 boxes a founder must tick. We save these exact words with the form.
export const promises = [
  'This is a Muslim-owned business.',
  'Halalpreneur may show my public answers and photos on its website, Instagram and YouTube. I can ask to remove them at any time.',
  'My answers and photos are true and my own, and I will not ask the public for investment.',
  'I am 18 or older.',
];

// Every written answer: the most letters it may have, and what we say when a needed one is empty.
// "onPage" = everyone will see it, so it must not hold a phone number or an email.
interface Text { max: number; empty?: string; onPage?: boolean; lines?: boolean }
export const texts = {
  founder: { max: 60, empty: 'Please write your name.', onPage: true },
  whatsapp: { max: 30 }, // can stay empty when people order on WhatsApp: then MAS uses that number too
  email: { max: 120 },
  name: { max: 50, empty: 'Please write the name of your business.', onPage: true },
  line: { max: 90, empty: 'Please say in one line what you sell.', onPage: true },
  city: { max: 40, empty: 'Please write your city.', onPage: true },
  region: { max: 40, onPage: true }, // we know the state of most Indian cities
  since: { max: 4 },
  about: { max: 600, onPage: true, lines: true },
  why: { max: 400, onPage: true, lines: true },
  orderTo: { max: 300 },
  howToOrder: { max: 200, onPage: true, lines: true },
  deliversTo: { max: 60, onPage: true },
  readyIn: { max: 60, onPage: true },
  payBy: { max: 60, onPage: true },
  returns: { max: 80, onPage: true },
  searchWords: { max: 200, onPage: true },
  offer: { max: 120, onPage: true },
  proof: { max: 90, onPage: true },
} satisfies Record<string, Text>;
// The short points "Before you order". The founder can leave each one empty, and then it is not shown.
export const buyingFacts = [
  { key: 'deliversTo', column: 'delivers_to', title: 'Delivery area', ask: 'Where do you deliver?', example: 'Example: All of Hyderabad, from ₹60' },
  { key: 'readyIn', column: 'ready_in', title: 'Ready in', ask: 'How long until it is ready?', example: 'Example: 2 days' },
  { key: 'payBy', column: 'pay_by', title: 'How to pay', ask: 'How do people pay you?', example: 'Example: UPI or cash on delivery. Do not write your UPI ID here.' },
  { key: 'returns', column: 'returns', title: 'Returns', ask: 'What if something is wrong?', example: 'Example: New cake or money back on the same day' },
] as const;
export const maxProductName = 60;
export const maxPrice = 24;
export const maxProducts = 4;
export const maxPhotos = 5;

// The links a founder can add. "sites" = the link must belong to that website.
interface LinkKind { key: string; name: string; example: string; sites?: string[]; fromName?: (name: string) => string }
export const linkKinds: LinkKind[] = [
  { key: 'instagram', name: 'Instagram', example: '@yourshop', sites: ['instagram.com'], fromName: (n) => `https://www.instagram.com/${n}/` },
  { key: 'website', name: 'Website', example: 'yourshop.com' },
  { key: 'maps', name: 'Google Maps', example: 'Tap Share in Google Maps, then copy the link' },
  { key: 'youtube', name: 'YouTube', example: '@yourchannel', sites: ['youtube.com', 'youtu.be'], fromName: (n) => `https://www.youtube.com/@${n}` },
  { key: 'facebook', name: 'Facebook', example: 'facebook.com/yourshop', sites: ['facebook.com', 'fb.com', 'fb.me'] },
  { key: 'linkedin', name: 'LinkedIn', example: 'linkedin.com/in/yourname', sites: ['linkedin.com'] },
  { key: 'marketplace', name: 'Marketplace', example: 'Your shop on Amazon, Flipkart, Meesho or Etsy' },
  { key: 'app', name: 'App', example: 'Your app in the Play Store or App Store' },
  { key: 'other', name: 'Other link', example: 'Menu, catalogue or anything else' },
];

// The steps of the form, and which answers are in each. If something is wrong we know where to go.
// The first 4 are the quick listing: only what a good page needs. "more" = not needed, the founder can add it now or later.
interface Step { title: string; fields: string[]; more?: string } // more = why it is worth it
export const steps: Step[] = [
  { title: 'Your business', fields: ['name', 'line', 'category', 'city', 'region'] },
  { title: 'One good photo', fields: ['photos', 'product1'] },
  { title: 'Orders', fields: ['orderBy', 'orderTo', 'whatsapp', 'sellsIn', 'stage'] },
  { title: 'Check and send', fields: ['founder', 'promises'] },
  { title: 'More products', more: 'Up to 4, each with its own order button', fields: ['products', 'productPhotos', 'searchWords', 'offer'] },
  { title: 'Before people order', more: 'Delivery, payment, returns: fewer questions for you', fields: [...buyingFacts.map((f) => f.key), 'howToOrder'] },
  { title: 'Your story', more: 'People like to buy from a person they know', fields: ['about', 'why', 'founderPhoto', 'proof', 'since'] },
  { title: 'Logo and links', more: 'All your links on one page', fields: ['logo', ...linkKinds.map((l) => `link-${l.key}`)] },
  { title: 'Growing', more: 'Partners, advice, investors', fields: ['lookingFor', 'investors', 'email', 'revenue'] },
];
export const lastStep = steps.findIndex((s) => s.more) - 1; // "Check and send"

/** All answers a founder can change on the private page. Nothing private is in this list. */
export const moreKeys = [
  ...Array.from({ length: maxProducts }, (_, i) => [`product${i + 1}`, `price${i + 1}`]).flat(),
  'line', 'searchWords', 'offer', ...buyingFacts.map((f) => f.key), 'howToOrder', 'about', 'why', 'proof', 'since', ...linkKinds.map((l) => `link-${l.key}`), 'lookingFor', 'investors',
];
export const isMoreCode = (text: string) => /^[\da-f]{24}$/.test(text);
export const photoNeeded = 'Please add one photo of your product or work. Without a photo people do not order.';

/** The step of a field. "product2" belongs to "products", "promise1" to "promises". */
export const stepOf = (field: string) =>
  steps.findIndex((s) => s.fields.includes(field) || s.fields.includes(field.replace(/\d+$/, 's')));

/** Does this look like our reference number, HP-7K3F2M? */
export const isRef = (text: string) => /^HP-[2-9A-Z]{6}$/.test(text);

// ---------- Cleaning and checking ----------

/** Removes hidden signs that can break a page. Keeps all languages and emoji. */
export function clean(value: unknown, lines = false): string {
  if (typeof value !== 'string') return '';
  const text = value
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B\u2028\u2029\u202A-\u202E\u2066-\u2069\uFEFF]/g, ' ');
  return (lines ? text.replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*\n\s*/g, '\n\n') : text.replace(/\s+/g, ' ')).trim();
}

/** "98765 43210" becomes "+919876543210". Gives nothing back when it is not a phone number. */
export function readPhone(text: string): string {
  if (/[^\d\s+().-]/.test(text)) return '';
  let digits = text.replace(/\D/g, '');
  if (/^\s*(\+|00)/.test(text)) digits = digits.replace(/^00/, '');
  else if (/^0?[6-9]\d{9}$/.test(digits)) digits = '91' + digits.slice(-10); // an Indian mobile number
  else if (!/^91[6-9]\d{9}$/.test(digits)) return ''; // we can't know the country
  if (digits.startsWith('91')) {
    digits = digits.replace(/^910(?=\d{10}$)/, '91'); // +91 098… is a common mistake
    return /^91[1-9]\d{9}$/.test(digits) ? '+' + digits : '';
  }
  return /^[1-9]\d{7,14}$/.test(digits) ? '+' + digits : '';
}

/** "@yourshop" or "yourshop.com" becomes a full https:// link. Gives nothing back when it is wrong. */
export function readLink(text: string, kind: Partial<LinkKind> = {}): string {
  const name = text.replace(/^@/, '');
  if (kind.fromName && /^[\w.-]{2,60}$/.test(name) && !/\.(com|in|be|net|org)$/i.test(name)) return kind.fromName(name);
  let full = text.replace(/^http:\/\//i, 'https://');
  if (!/^[a-z][a-z\d+.-]*:/i.test(full)) full = 'https://' + full;
  let url: URL;
  try {
    url = new URL(full);
  } catch {
    return '';
  }
  const host = url.hostname;
  if (url.protocol !== 'https:' || url.username || url.password) return '';
  if (!/^[a-z\d.-]+\.[a-z][a-z\d-]+$/i.test(host)) return ''; // needs a real ending like .com
  if (kind.sites && !kind.sites.some((site) => host === site || host.endsWith('.' + site))) return '';
  const link = url.href.replaceAll("'", '%27');
  return link.length <= texts.orderTo.max ? safeLink(link) : '';
}

/** "650" becomes "₹650". Other prices stay as they are written. */
export const readPrice = (text: string) =>
  /^[\d,]+$/.test(text) && /\d/.test(text) ? '₹' + Number(text.replaceAll(',', '')).toLocaleString('en-IN') : text;

// 10 to 13 digits together look like a phone number. A 14-digit food licence number is fine.
export const hasPhone = (text: string) => /(?<![\d,.])(?:\+?\d[\s-]?){9,12}\d(?![\d,])/.test(text);
export const hasEmail = (text: string) => /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text);

export const isEmail = (text: string) => /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]{2,}$/.test(text);

export interface Listing {
  founder: string; whatsapp: string; email: string; revenue: string;
  name: string; line: string; category: string; city: string; region: string;
  sellsIn: string; stage: string; since: number | null; about: string; why: string;
  products: { name: string; price: string }[]; searchWords: string;
  deliversTo: string; readyIn: string; payBy: string; returns: string;
  orderBy: string; orderTo: string; howToOrder: string; offer: string;
  links: { name: string; url: string }[];
  lookingFor: string[]; proof: string; openToInvestors: boolean;
}

/**
 * Checks all answers of the form.
 * "errors" says what to fix, for each field. "listing" has the clean answers, ready to save.
 * "slots" says from which place in the form (1 to 4) each product came, to find its photo.
 */
export function checkListing(raw: Record<string, unknown>) {
  const errors: Record<string, string> = {};
  const t = {} as Record<keyof typeof texts, string>;

  for (const [key, rule] of Object.entries(texts) as [keyof typeof texts, Text][]) {
    const text = (t[key] = clean(raw[key], rule.lines));
    const tooMany = text.length - rule.max;
    if (!text && rule.empty) errors[key] = rule.empty;
    else if (tooMany > 0) errors[key] = `This is too long. Please make it ${tooMany} ${tooMany === 1 ? 'letter' : 'letters'} shorter.`;
    else if (rule.onPage && hasPhone(text)) errors[key] = 'Please take the phone number out. Everyone can see this. Your order number goes in “Orders”.';
    else if (rule.onPage && hasEmail(text)) errors[key] = 'Please take the email address out. Everyone can see this.';
  }

  // One answer from a list
  const choose = (key: string, list: string[], empty: string) => {
    const answer = clean(raw[key]);
    if (list.includes(answer)) return answer;
    if (answer || empty) errors[key] = empty || 'Please choose one from the list.';
    return '';
  };

  // A UPI ID (name@bank) belongs in the chat with the customer. In public, somebody could swap or misuse it.
  if (/\S@\S/.test(t.payBy)) errors.payBy ??= 'Please take your UPI ID out. Send it to the customer in the chat.';

  // "Hyderabad" is in Telangana: we know that, so the founder does not have to write it
  const region = t.region || stateFor(cityName(t.city));
  if (!region && t.city) errors.region ??= 'Please write your state or country.';

  let whatsapp = readPhone(t.whatsapp);
  if (t.whatsapp && !whatsapp) errors.whatsapp ??= 'Please check this number. If it is not Indian, start with + and the country code, like +971.';
  if (t.email && !isEmail(t.email)) errors.email ??= 'Please check this email. It should look like name@gmail.com.';
  const thisYear = new Date().getFullYear();
  if (t.since && !(/^\d{4}$/.test(t.since) && +t.since >= 1900 && +t.since <= thisYear)) errors.since ??= `Please write a year with 4 numbers, up to ${thisYear}.`;

  const products: Listing['products'] = [];
  const slots: number[] = [];
  for (let i = 1; i <= maxProducts; i++) {
    const name = clean(raw[`product${i}`]);
    const price = readPrice(clean(raw[`price${i}`]));
    if (!name && !price) continue;
    if (!name) errors[`product${i}`] = 'What is this price for? Please write the product.';
    else if (!price) errors[`product${i}`] = 'Please add a price. You can also write “Ask for price”.';
    else if (name.length > maxProductName) errors[`product${i}`] = `The name is too long. Please use up to ${maxProductName} letters.`;
    else if (price.length > maxPrice) errors[`product${i}`] = `The price is too long. Please use up to ${maxPrice} letters.`;
    else if (hasPhone(name + ' / ' + price) || hasEmail(name + ' ' + price)) errors[`product${i}`] = 'Please take the phone number or email out. Everyone can see this.';
    products.push({ name, price });
    slots.push(i);
  }

  // The public order number or link
  const orderBy = choose('orderBy', orderWays, 'Please choose how people order from you.');
  let orderTo = '';
  if (!errors.orderTo && orderBy) {
    const isNumber = orderBy === 'whatsapp' || orderBy === 'phone';
    const kind = orderBy === 'instagram' ? linkKinds[0] : {};
    orderTo = isNumber ? readPhone(t.orderTo) : t.orderTo && readLink(t.orderTo, kind);
    if (!t.orderTo) errors.orderTo = isNumber ? 'Please write the number for orders.' : 'Please add the link for orders.';
    else if (!orderTo && isNumber) errors.orderTo = 'Please check this number. If it is not Indian, start with + and the country code, like +971.';
    else if (!orderTo) errors.orderTo = orderBy === 'instagram' ? 'Please write your Instagram name, like @yourshop.' : 'Please check this link. It should look like yourshop.com.';
  }
  // Only this way round: a public number may be used for the private talk, never a private one for the page
  if (!t.whatsapp && orderBy === 'whatsapp') whatsapp = orderTo;
  else if (!t.whatsapp) errors.whatsapp ??= 'Please write your WhatsApp number, so we can tell you when your page is live.';

  const links: Listing['links'] = [];
  for (const kind of linkKinds) {
    const text = clean(raw[`link-${kind.key}`]);
    if (!text) continue;
    const url = readLink(text, kind);
    if (/^https:\/\/(wa\.me|(api|web)\.whatsapp\.com)\/\D*\d{8}/i.test(url)) {
      errors[`link-${kind.key}`] = 'Please take the WhatsApp number out. Your order number goes in “Orders”.';
      continue;
    }
    if (url) links.push({ name: kind.name, url });
    else errors[`link-${kind.key}`] = kind.sites ? `This is not a ${kind.name} link. Example: ${kind.example}` : 'Please check this link. It should look like yourshop.com.';
  }

  const promised = promises.filter((_, i) => clean(raw[`promise${i + 1}`]) === 'yes').length;
  if (promised < promises.length) errors.promises = 'Please tick all 4 boxes. Without them we can’t list your business.';

  const listing: Listing = {
    founder: t.founder, whatsapp, email: t.email, name: t.name, line: t.line, city: t.city, region,
    since: t.since ? Number(t.since) : null, about: t.about, why: t.why, searchWords: t.searchWords, howToOrder: t.howToOrder, offer: t.offer, proof: t.proof,
    deliversTo: t.deliversTo, readyIn: t.readyIn, payBy: t.payBy, returns: t.returns,
    category: choose('category', categories.map((c) => c.name), 'Please choose what fits best. “Other” is fine too.'),
    sellsIn: choose('sellsIn', sellsIn, 'Please choose where you sell.'),
    stage: choose('stage', stages, 'Please choose your stage.'),
    revenue: choose('revenue', revenues, ''),
    openToInvestors: choose('investors', ['yes', 'no'], '') === 'yes',
    lookingFor: wishes.filter((w) => clean(raw.lookingFor, true).split('\n').includes(w)),
    products, orderBy, orderTo, links,
  };
  return { errors, listing, slots };
}
