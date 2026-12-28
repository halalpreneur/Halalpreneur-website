// All categories a business can choose. Each has a drawing, for businesses without a photo.
import type { Colour, WindowShape } from './businesses';

export interface Category {
  name: string;
  short: string; // the short name on the label sheet of Home
  art: string;
  colour: Colour;
  window: WindowShape;
  words?: string; // more words people type in the search, when they mean this category
}

export const categories: Category[] = [
  { name: 'Food and drinks', short: 'Food', art: 'food', colour: 'crm', window: 'arch', words: 'food meal' },
  { name: 'Fashion and clothing', short: 'Clothes', art: 'cloth', colour: 'mus', window: 'plate', words: 'clothes dress' },
  { name: 'Beauty and personal care', short: 'Beauty', art: 'soap', colour: 'pnk', window: 'plate', words: 'beauty skincare' },
  { name: 'Education', short: 'Education', art: 'book', colour: 'crm', window: 'plate', words: 'tutor tuition teacher class' },
  { name: 'Tech and apps', short: 'Tech', art: 'phone', colour: 'pnk', window: 'plate', words: 'software' },
  { name: 'Travel', short: 'Travel', art: 'hill', colour: 'crm', window: 'arch', words: 'trip tour' },
  { name: 'Gifts and home', short: 'Gifts and home', art: 'gift', colour: 'mus', window: 'plate', words: 'gift home' },
  { name: 'Health and fitness', short: 'Health', art: 'health', colour: 'mus', window: 'plate', words: 'gym' },
  { name: 'Services', short: 'Services', art: 'tools', colour: 'crm', window: 'plate' },
  { name: 'Retail and e-commerce', short: 'Retail', art: 'bag', colour: 'pnk', window: 'plate', words: 'shop' },
  { name: 'Media and content', short: 'Media', art: 'camera', colour: 'mus', window: 'plate' },
  { name: 'Social impact', short: 'Social impact', art: 'plant', colour: 'crm', window: 'arch' },
  { name: 'Other', short: 'Other', art: 'matchbox', colour: 'pnk', window: 'plate' },
];

export const categoryOf = (name: string) => categories.find((c) => c.name === name) ?? categories.at(-1)!;

/** Every business has its own colour, made from its name. The founder form shows the same colour. */
export function labelColour(name: string): Colour {
  const colours: Colour[] = ['mus', 'pnk', 'crm', 'blu', 'red', 'dee'];
  let n = 0;
  for (const letter of name.trim().toLowerCase()) n = (n * 19 + letter.codePointAt(0)!) % 9973;
  return colours[n % colours.length];
}
