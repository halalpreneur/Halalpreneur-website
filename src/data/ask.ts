// "Ask the ummah" ( /ask ): all its rules. The phone and the server use the same file.
import { todayInIndia } from './founder';
import { hasEmail, hasPhone } from './listing';

export const maxWhat = 200;
export const maxBudget = 40;
export const maxPrice = 40;
export const maxNote = 300;
export const daysAhead = 180; // the latest day a customer can choose
export const daysOpen = 30; // without a day, a request closes after this
export const keepDays = 30; // this long after the end we delete it, with the name and the number
export const mostOpen = 3; // open requests for one phone number
export const mostNewInOneDay = 40; // for everybody together, so a robot can't fill the list
export const mostShops = 10; // MAS ticks at most this many at first

export const isAskCode = (text: string) => /^[\da-f]{24}$/.test(text);
export const isAskRef = (text: string) => /^A-[2-9A-Z]{6}$/.test(text);

/** "" = no day chosen. null = this day is not possible. */
export function readNeedBy(text: string): string | null {
  if (!text) return '';
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text)) && text >= todayInIndia() && text <= todayInIndia(daysAhead);
  return ok ? text : null;
}

// Things we do not help to buy ( the same as what we do not list ). MAS reads every request, so this only stops the clear ones.
const allowed = /alcohol[- ]?free|non[- ]?alcoholic|without alcohol|wine[- ](colou?r(ed)?|red)|interest[- ]free|without interest|no interest/gi;
const banned = /\b(alcohol|liquor|beer|wine|whisky|whiskey|vodka|pork|bacon|gambling|betting|casino|lottery|satta|loans?|on interest|porn|escorts?|adult (content|toys?)|fixed returns?|guaranteed returns?|invest(ment|ing)? (scheme|plan|offer)s?)\b/i;
export const notAllowed = (text: string) => banned.test(text.replace(allowed, ' '));

const linkLike = /(https?:\/\/|www\.|wa\.me|\.com\b|\.in\b)/i;
/** Gives a message when a text that others read has a number, an email or a link in it, or asks for something we do not allow. */
export function textProblem(text: string): string {
  if (hasPhone(text) || hasEmail(text) || linkLike.test(text)) return 'Please leave out phone numbers, emails and links.';
  if (notAllowed(text)) return 'We can’t help with this. We do not allow alcohol, pork, gambling, loans with interest, adult content or “fixed return” schemes.';
  return '';
}

export interface AskState { open: boolean; title: string; text: string }
export function askState(a: { status: string; ends: string; reason: string }): AskState {
  if (a.status === 'rejected') return { open: false, title: 'We can’t send this one', text: a.reason || 'We looked carefully, and we are sorry, we can’t send this request to founders.' };
  if (a.status === 'closed' || a.ends < todayInIndia()) return { open: false, title: 'This request is closed', text: 'No new answers come in. We delete it, with your name and number, after 30 days.' };
  if (a.status === 'new') return { open: true, title: 'We are checking it', text: 'We read every request first. Then the founders who fit can see it. Come back here for their answers.' };
  return { open: true, title: 'Founders can answer now', text: 'Their answers show up on this page. We can’t promise that somebody answers.' };
}
