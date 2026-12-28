// The 8 category labels on Home, in the order of the design.
import type { Colour, WindowShape } from './businesses';

export const categories: { name: string; art: string; colour: Colour; window: WindowShape }[] = [
  { name: 'Cakes', art: 'cake', colour: 'crm', window: 'arch' },
  { name: 'Home food', art: 'food', colour: 'mus', window: 'arch' },
  { name: 'Clothes', art: 'cloth', colour: 'pnk', window: 'plate' },
  { name: 'Skincare', art: 'soap', colour: 'crm', window: 'plate' },
  { name: 'Classes', art: 'book', colour: 'pnk', window: 'plate' },
  { name: 'Apps', art: 'phone', colour: 'crm', window: 'plate' },
  { name: 'Trips', art: 'hill', colour: 'mus', window: 'arch' },
  { name: 'Gifts', art: 'gift', colour: 'pnk', window: 'plate' },
];
