// "Checked by Halalpreneur": the ONE list of what MAS checks. The ticks in admin, the box on a business page,
// Home and Terms all take their words from here, so they always say the same.

interface Check {
  key: string;
  text: string; // the tick in admin, and the line in the public box
  how: string; // for Home: what it means
  fix: string; // what the founder reads when this point is not good yet
}
export const checks: Check[] = [
  { key: 'photos', text: 'The photos are real', how: 'They show the founder’s own products or work, not pictures copied from the internet.', fix: 'Photos: please send us 3 to 5 real photos of your own products or work.' },
  { key: 'links', text: 'The links work', how: 'We open the Instagram, website and all other links.', fix: 'Links: one of your links does not open. Please send us the right one.' },
  { key: 'prices', text: 'The prices are clear', how: 'You see the full price, or you see that you should ask.', fix: 'Prices: please send us the full price of each product.' },
  { key: 'number', text: 'The order number or link works', how: 'We try it ourselves before the page goes live.', fix: 'Order number: we could not reach you there. Please send us the right number or link.' },
  { key: 'halal', text: 'Nothing haram on the page', how: 'No alcohol, pork, gambling, adult content or loans with interest.', fix: 'One product does not fit our rules. Please tell us more about it, or we leave it out.' },
  { key: 'money', text: 'No investment or “fixed return” offer', how: 'A business that asks the public for money is refused.', fix: 'Please take out the part about investment or returns. We can’t show that.' },
];

/** The one line about what we do not check. Use it everywhere, never write it in other words. */
export const notChecked = 'Not checked: halal certificate, quality and payments.';

interface Page { ticked: string[]; photo: string; founderPhoto: string; logo: string; links: unknown[]; products: unknown[] }
/** What the public box may say: only what MAS ticked, and only about things that are on the page. */
export function passed(b: Page): Check[] {
  const has: Record<string, boolean> = {
    photos: !!(b.photo || b.founderPhoto || b.logo || b.products.some((p) => (p as { photo?: string }).photo)),
    links: b.links.length > 0,
    prices: b.products.length > 0,
  };
  return checks.filter((c) => b.ticked.includes(c.key) && has[c.key] !== false);
}
