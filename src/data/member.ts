// The member card and the invite: rules that the phone and the server share.
import { readCity } from './cities';
import { clean, isEmail, readPhone } from './listing';

export const foundingMembers = 500; // the first 500 are "Founding members"

/** What stays on the visitor's own phone, to show the card again. No WhatsApp number and no email. */
export interface Member { number: number; name: string; city: string; year: number; colour?: string }

/** Checks the invite. The phone uses it to help at once, the server uses it again. */
export function checkMember(raw: Record<string, unknown>) {
  const name = clean(raw.name);
  const city = readCity(raw.city);
  const by = raw.by === 'whatsapp' || raw.by === 'email' ? raw.by : '';
  const typed = clean(raw.contact);
  const contact = by === 'whatsapp' ? readPhone(typed) : by === 'email' && isEmail(typed) && typed.length <= 120 ? typed.toLowerCase() : '';

  const wrong = (field: string, message: string) => ({ field, message, person: undefined });
  if (!name) return wrong('name', 'Please write your name. It goes on your card.');
  if (name.length > 40) return wrong('name', 'This name is too long for the card. Please use up to 40 letters.');
  if (!city) return wrong('city', 'Please write your city.');
  if (!by) return wrong('by', 'Please choose WhatsApp or email.');
  if (!contact) {
    return wrong('contact', by === 'email'
      ? 'Please check your email. It should look like name@gmail.com.'
      : 'Please check this number. If it is not Indian, start with + and the country code, like +971.');
  }
  if (raw.agree !== 'yes') return wrong('agree', 'Please tick this box. Without it we can’t save your contact.');
  return { person: { name, city, by, contact, updates: raw.updates === 'yes' }, field: '', message: '' };
}
