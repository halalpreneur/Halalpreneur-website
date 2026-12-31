// All categories a business can choose. Each has a drawing, for businesses without a photo.
import type { Colour, WindowShape } from './businesses';

export interface Category {
  name: string;
  short: string; // the short name on the label sheet of Home
  one: string; // for a sentence: "when we add a food business in Hyderabad"
  many: string; // for a sentence: "2 new food businesses in Hyderabad"
  art: string;
  colour: Colour;
  window: WindowShape;
}

export const categories: Category[] = [
  { name: 'Food and drinks', short: 'Food', one: 'a food business', many: 'food businesses', art: 'food', colour: 'crm', window: 'arch' },
  { name: 'Fashion and clothing', short: 'Clothes', one: 'a clothing brand', many: 'clothing brands', art: 'cloth', colour: 'mus', window: 'plate' },
  { name: 'Beauty and personal care', short: 'Beauty', one: 'a beauty brand', many: 'beauty brands', art: 'soap', colour: 'pnk', window: 'plate' },
  { name: 'Education', short: 'Education', one: 'a teacher or a course', many: 'teachers and courses', art: 'book', colour: 'crm', window: 'plate' },
  { name: 'Tech and apps', short: 'Tech', one: 'a tech business', many: 'tech businesses', art: 'phone', colour: 'pnk', window: 'plate' },
  { name: 'Travel', short: 'Travel', one: 'a travel business', many: 'travel businesses', art: 'hill', colour: 'crm', window: 'arch' },
  { name: 'Gifts and home', short: 'Gifts and home', one: 'a gift or home shop', many: 'gift and home shops', art: 'gift', colour: 'mus', window: 'plate' },
  { name: 'Health and fitness', short: 'Health', one: 'a health business', many: 'health businesses', art: 'health', colour: 'mus', window: 'plate' },
  { name: 'Services', short: 'Services', one: 'a service', many: 'services', art: 'tools', colour: 'crm', window: 'plate' },
  { name: 'Retail and e-commerce', short: 'Retail', one: 'a shop', many: 'shops', art: 'bag', colour: 'pnk', window: 'plate' },
  { name: 'Media and content', short: 'Media', one: 'a media business', many: 'media businesses', art: 'camera', colour: 'mus', window: 'plate' },
  { name: 'Social impact', short: 'Social impact', one: 'a social project', many: 'social projects', art: 'plant', colour: 'crm', window: 'arch' },
  { name: 'Other', short: 'Other', one: 'something new', many: 'shops', art: 'matchbox', colour: 'pnk', window: 'plate' },
];

export const categoryOf = (name: string) => categories.find((c) => c.name === name) ?? categories.at(-1)!;

/** Every business has its own colour, made from its name. The founder form shows the same colour. */
export function labelColour(name: string): Colour {
  const colours: Colour[] = ['mus', 'pnk', 'crm', 'blu', 'red', 'dee'];
  let n = 0;
  for (const letter of name.trim().toLowerCase()) n = (n * 19 + letter.codePointAt(0)!) % 9973;
  return colours[n % colours.length];
}
