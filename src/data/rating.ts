// All rules for ratings. The phone and the server use the same file.
import { clean, hasEmail, hasPhone } from './listing';

export const maxWords = 120;
/** So long after the order tap we ask. Before that nothing has arrived, and faking many ratings stays slow. */
export const waitHours = 12;

export interface Rated { count: number; sum: number } // sum = all stars together
export interface Rating { stars: number; words: string; month: string } // month like 2026-12. We show no name and no day

/** 4.6 */
export const average = ({ count, sum }: Rated) => (count ? (sum / count).toFixed(1) : '');

// "Highest rated" does not use the plain average, because then one single 5 beats 40 good ratings.
// Every business starts with 5 pretend ratings of 3.5 stars. Real ratings push them away slowly:
//   1 rating with 5 stars -> 3.8      10 ratings with 4.5 -> 4.2      40 ratings with 4.6 -> 4.5
// The pretend ratings are only for the order. Nobody sees them. A new business has 3.5, so it comes before bad ones.
const pretend = { count: 5, stars: 3.5 };
export const score = ({ count, sum }: Rated) => (pretend.count * pretend.stars + sum) / (pretend.count + count);

/** A random number for one browser and one business, or the end of a rating link. */
export const isTicket = (text: string) => /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(text);
export const isRateCode = (text: string) => /^[\da-f]{12}$/.test(text);

/** Checks what a customer sent. "problem" = what to say when it is not good. */
export function checkRating(sent: Record<string, unknown>): { stars: number; words: string; problem?: string; field?: string } {
  const stars = Number(sent.stars);
  const words = clean(sent.words);
  const no = (problem: string, field: string) => ({ stars, words, problem, field });
  if (![1, 2, 3, 4, 5].includes(stars)) return no('Please tap the stars first.', 'stars');
  if (words.length > maxWords) return no(`This is too long. Please use up to ${maxWords} letters.`, 'words');
  if (hasPhone(words) || hasEmail(words) || /https?:|www\.|wa\.me|\.(com|net|org|link|shop)\b/i.test(words)) return no('Please take the phone number, email or link out. Everyone can see this.', 'words');
  return { stars, words };
}
