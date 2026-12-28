// All categories a business can choose. Each has a drawing, for businesses without a photo.
import type { Colour, WindowShape } from './businesses';

export interface Category {
  name: string;
  short: string; // the short name on the label sheet of Home
  art: string;
  colour: Colour;
  window: WindowShape;
}

export const categories: Category[] = [
  { name: 'Food and drinks', short: 'Food', art: 'food', colour: 'crm', window: 'arch' },
  { name: 'Fashion and clothing', short: 'Clothes', art: 'cloth', colour: 'mus', window: 'plate' },
  { name: 'Beauty and personal care', short: 'Beauty', art: 'soap', colour: 'pnk', window: 'plate' },
  { name: 'Education', short: 'Education', art: 'book', colour: 'crm', window: 'plate' },
  { name: 'Tech and apps', short: 'Tech', art: 'phone', colour: 'pnk', window: 'plate' },
  { name: 'Travel', short: 'Travel', art: 'hill', colour: 'crm', window: 'arch' },
  { name: 'Gifts and home', short: 'Gifts and home', art: 'gift', colour: 'mus', window: 'plate' },
  { name: 'Health and fitness', short: 'Health', art: 'health', colour: 'mus', window: 'plate' },
  { name: 'Services', short: 'Services', art: 'tools', colour: 'crm', window: 'plate' },
  { name: 'Retail and e-commerce', short: 'Retail', art: 'bag', colour: 'pnk', window: 'plate' },
  { name: 'Media and content', short: 'Media', art: 'camera', colour: 'mus', window: 'plate' },
  { name: 'Social impact', short: 'Social impact', art: 'plant', colour: 'crm', window: 'arch' },
  { name: 'Other', short: 'Other', art: 'matchbox', colour: 'pnk', window: 'plate' },
];
