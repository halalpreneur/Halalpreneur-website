// What we know about one business, and the one place where pages ask for businesses.
import { sampleBusinesses } from './sample-businesses';

export type Colour = 'red' | 'mus' | 'pnk' | 'crm' | 'blu' | 'dee'; // clay, yellow, pink, cream, violet, green
export type WindowShape = 'arch' | 'oval' | 'plate' | 'tomb'; // the shape of the picture window

export interface Business {
  slug: string; // the end of its address: /b/crumbs-by-sana
  name: string;
  founder: string;
  line: string;
  category: string;
  city: string;
  stage: string;
  since: number;
  priceFrom: number; // 0 = no price yet
  photo: string; // empty = show a drawing instead
  photoPosition?: string;
  photoToAdd?: string; // a note in the design: this founder photo is still missing
  art: string; // the name of a drawing in src/art
  colour: Colour;
  window: WindowShape;
  openToInvestors: boolean;
  proof: string;
  offer: string;
  howToOrder: string;
  story: string;
  products: { name: string; price: string }[];
  searchWords: string;
}

// Today this gives the made-up businesses. Later it will read the database,
// and the pages will not need any change.
export function getBusinesses(): Business[] {
  return sampleBusinesses;
}

export function priceText(b: Business): string {
  if (b.priceFrom) return 'from ₹' + b.priceFrom.toLocaleString('en-IN');
  return b.stage === 'Idea' ? 'coming soon' : 'free';
}
