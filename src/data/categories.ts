// All categories a business can choose. Each has a drawing, for businesses without a photo.
import type { Colour, WindowShape } from './businesses';

export interface Category {
  name: string;
  short: string; // the short name on the label sheet of Home
  one: string; // for a sentence: "when we add a food business in Hyderabad"
  art: string;
  colour: Colour;
  window: WindowShape;
  words?: string; // more words people type in the search, when they mean this category
}

export const categories: Category[] = [
  { name: 'Food and drinks', short: 'Food', one: 'a food business', art: 'food', colour: 'crm', window: 'arch', words: 'food meal' },
  { name: 'Fashion and clothing', short: 'Clothes', one: 'a clothing brand', art: 'cloth', colour: 'mus', window: 'plate', words: 'clothes dress' },
  { name: 'Beauty and personal care', short: 'Beauty', one: 'a beauty brand', art: 'soap', colour: 'pnk', window: 'plate', words: 'beauty skincare' },
  { name: 'Education', short: 'Education', one: 'a teacher or a course', art: 'book', colour: 'crm', window: 'plate', words: 'tutor tuition teacher class' },
  { name: 'Tech and apps', short: 'Tech', one: 'a tech business', art: 'phone', colour: 'pnk', window: 'plate', words: 'software' },
  { name: 'Travel', short: 'Travel', one: 'a travel business', art: 'hill', colour: 'crm', window: 'arch', words: 'trip tour' },
  { name: 'Gifts and home', short: 'Gifts and home', one: 'a gift or home shop', art: 'gift', colour: 'mus', window: 'plate', words: 'gift home' },
  { name: 'Health and fitness', short: 'Health', one: 'a health business', art: 'health', colour: 'mus', window: 'plate', words: 'gym' },
  { name: 'Services', short: 'Services', one: 'a service', art: 'tools', colour: 'crm', window: 'plate' },
  { name: 'Retail and e-commerce', short: 'Retail', one: 'a shop', art: 'bag', colour: 'pnk', window: 'plate', words: 'shop' },
  { name: 'Media and content', short: 'Media', one: 'a media business', art: 'camera', colour: 'mus', window: 'plate' },
  { name: 'Social impact', short: 'Social impact', one: 'a social project', art: 'plant', colour: 'crm', window: 'arch' },
  { name: 'Other', short: 'Other', one: 'something new', art: 'matchbox', colour: 'pnk', window: 'plate' },
];

export const categoryOf = (name: string) => categories.find((c) => c.name === name) ?? categories.at(-1)!;

/** Every business has its own colour, made from its name. The founder form shows the same colour. */
export function labelColour(name: string): Colour {
  const colours: Colour[] = ['mus', 'pnk', 'crm', 'blu', 'red', 'dee'];
  let n = 0;
  for (const letter of name.trim().toLowerCase()) n = (n * 19 + letter.codePointAt(0)!) % 9973;
  return colours[n % colours.length];
}
